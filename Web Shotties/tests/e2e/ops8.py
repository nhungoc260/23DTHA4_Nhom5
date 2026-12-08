"""E2E v25: sơ đồ ghế, MoMo, ZaloPay, OnePAY, đăng nhập Facebook. Cổng thanh toán và Facebook là máy chủ GIẢ ở :3998 (KHÔNG phải sandbox thật);
chữ ký được tính độc lập bằng Python. Chạy sau smoke.py trên database sạch, cần TT_HUE, psql và các biến trong run_e2e.sh."""
import os, json, hmac, hashlib, subprocess, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qsl, parse_qs, urlencode
from playwright.sync_api import sync_playwright
B="http://localhost:3100"; F="http://127.0.0.1:3998"; res=[]
def ck(n,o,i=""): res.append((n,o)); print(("PASS " if o else "FAIL ")+n+(" | "+str(i)[:200] if i else ""),flush=True)
def sql(q): return subprocess.run(["psql","-h","localhost","-U","app","shotties_test","-Atq","-c",q],capture_output=True,text=True,env=os.environ,check=True).stdout.strip()
def h256(k,s): return hmac.new(k if isinstance(k,bytes) else k.encode(),s.encode(),hashlib.sha256).hexdigest()
CREATE="accessKey amount extraData ipnUrl orderId orderInfo partnerCode redirectUrl requestId requestType".split()
RESULT="accessKey amount extraData message orderId orderInfo orderType partnerCode payType requestId responseTime resultCode transId".split()
def momo_sig(fields,p): return h256("sk","&".join(f"{k}={'ak' if k=='accessKey' else p.get(k,'')}" for k in fields))
OP_KEY=bytes.fromhex("6D0870CDE5F24F34F3915FB0045120DB")
def op_sig(p): return h256(OP_KEY,"&".join(f"{k}={p[k]}" for k in sorted(p) if (k.startswith("vpc_") or k.startswith("user_")) and k!="vpc_SecureHash" and p[k]!="")).upper()
got={}; fb={"id":"fb-100","name":"Khách Phây","email":"moi@fb.test","app_id":"123","proof_ok":None}; down={"on":False}
class Fake(BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def send(self,obj,code=200):
        b=json.dumps(obj).encode(); self.send_response(code); self.send_header("Content-Type","application/json"); self.end_headers(); self.wfile.write(b)
    def do_POST(self):
        raw=self.rfile.read(int(self.headers["Content-Length"])).decode()
        if down["on"]: self.send_response(500); self.end_headers(); self.wfile.write(b"<html>loi</html>"); return
        if self.path=="/momo":
            p=json.loads(raw); got["momo"]=p; ok=p.get("signature")==momo_sig(CREATE,p); got["momo_ok"]=ok
            return self.send({"resultCode":0 if ok else 11007,"payUrl":F+"/paypage/momo"})
        if self.path=="/zalo":
            p=dict(parse_qsl(raw,keep_blank_values=True)); got["zalo"]=p
            ok=p.get("mac")==h256("key1","|".join(p[k] for k in "app_id app_trans_id app_user amount app_time embed_data item".split())); got["zalo_ok"]=ok
            return self.send({"return_code":1 if ok else 2,"order_url":F+"/paypage/zalo"})
        self.send({},404)
    def do_GET(self):
        u=urlparse(self.path); q=dict(parse_qsl(u.query))
        if u.path=="/dialog":
            got["dialog"]=q; self.send_response(302); self.send_header("Location",q["redirect_uri"]+"?"+urlencode({"code":"thecode","state":q["state"]})); self.end_headers(); return
        if u.path.endswith("/oauth/access_token"):
            got["token"]=q
            return self.send({"access_token":"usertoken","token_type":"bearer"}) if q.get("client_secret")=="fbsecret" and q.get("code")=="thecode" else self.send({"error":1},400)
        if u.path=="/debug_token": return self.send({"data":{"is_valid":True,"app_id":fb["app_id"],"user_id":fb["id"]}} if q.get("access_token")=="123|fbsecret" else {"data":{"is_valid":False}})
        if u.path.endswith("/me"):
            fb["proof_ok"]=q.get("appsecret_proof")==h256("fbsecret","usertoken")
            m={"id":fb["id"],"name":fb["name"]}
            if fb["email"]: m["email"]=fb["email"]
            return self.send(m) if fb["proof_ok"] else self.send({},400)
        self.send_response(200); self.send_header("Content-Type","text/html"); self.end_headers(); self.wfile.write(b"<h1>Trang tra tien gia</h1>")
srv=ThreadingHTTPServer(("127.0.0.1",3998),Fake); threading.Thread(target=srv.serve_forever,daemon=True).start()
tt=os.environ["TT_HUE"]; PRICE=500000
with sync_playwright() as p:
    br=p.chromium.launch(); errs=[]
    def ctx(t=None,w=390):
        c=br.new_context(viewport={"width":w,"height":844})
        if t: c.add_cookies([{"name":"shotties_session","value":t,"url":B}])
        return c
    def page(c):
        pg=c.new_page(); pg.on("pageerror",lambda e: errs.append(str(e))); return pg
    cu=ctx(os.environ["TOK_CUST"]); C=cu.request; org=ctx(os.environ["TOK_ORG"],1280); O=org.request; anon=ctx().request
    staff=ctx(os.environ["TOK_STAFF"]).request; adm=ctx(os.environ["TOK_ADMIN"]).request
    def clean(): sql("""delete from "RateLimit" where key like 'gateway:%'""")
    def book(): 
        sql(f"""update "TicketType" set "maxPerUser"=50 where id='{tt}'""")
        r=C.post(B+"/api/bookings",data={"acceptTerms":True,"ticketTypeId":tt,"quantity":1}).json(); assert "code" in r,r; return r["code"]
    def nt(code): return int(sql(f"""select count(*) from "Ticket" t join "Booking" b on b.id=t."bookingId" where b.code='{code}'"""))
    def pay(code): return sql(f"""select p.status||'|'||coalesce(p."providerTxId",'')||'|'||coalesce(p.note,'') from "Payment" p join "Booking" b on b.id=p."bookingId" where b.code='{code}'""")
    def wait_done(pg):
        try: pg.get_by_role("heading",name="Thanh toán thành công").wait_for(timeout=12000); return True
        except Exception: return False
    def create(code,gw,req=None): return (req or C).post(B+"/api/payments/gateway/create",data={"code":code,"gateway":gw})
    def wait_text(pg,t):
        try: pg.get_by_text(t).first.wait_for(timeout=12000); return True
        except Exception: return False
    evil={"Origin":"https://cong-thanh-toan.example"} # máy chủ cổng gọi vào không cùng nguồn gốc

    # ---------- chung ----------
    code=book(); pg=page(cu); pg.goto(B+"/pay/"+code,wait_until="load")
    ck("trang trả tiền có nút MoMo, ZaloPay, OnePAY và VNPay",all(wait_text(pg,"Thanh toán qua "+n) for n in ["Ví MoMo","ZaloPay","OnePAY","VNPay"]))
    pg.screenshot(path="/tmp/v25_pay.png",full_page=True)
    ck("chưa đăng nhập không tạo được giao dịch (401)",create(code,"momo",anon).status==401)
    ck("người khác không tạo được giao dịch cho đơn này (404)",create(code,"momo",O).status==404)
    ck("tên cổng lạ bị từ chối (400)",create(code,"paypal").status==400)
    ck("yêu cầu tạo giao dịch khác nguồn gốc bị chặn (403)",C.post(B+"/api/payments/gateway/create",data={"code":code,"gateway":"momo"},headers=evil).status==403)
    down["on"]=True; pg.get_by_role("button",name="Thanh toán qua Ví MoMo").click()
    ck("cổng lỗi: báo lỗi nhưng mã QR ngân hàng vẫn còn",wait_text(pg,"Không kết nối được cổng thanh toán") and pg.get_by_alt_text("Mã QR thanh toán").is_visible()); down["on"]=False

    # ---------- MoMo ----------
    pg.get_by_role("button",name="Thanh toán qua Ví MoMo").click(); pg.wait_for_url(F+"/paypage/momo",timeout=12000)
    m=got["momo"]; ck("MoMo: chữ ký tạo đơn khớp chữ ký tính bằng Python",got["momo_ok"])
    ck("MoMo: đúng số tiền, mã đơn, địa chỉ IPN và quay về",m["amount"]==PRICE and m["orderId"][:11]==code and m["requestType"]=="captureWallet" and m["ipnUrl"]==B+"/api/payments/momo/ipn" and m["redirectUrl"]==B+"/payment/momo-return",m)
    ck("MoMo: không gửi Secret Key ra ngoài","sk" not in [str(v) for v in m.values()])
    def ipn(code,amount=PRICE,rc=0,trans=111,sign=True,partner="MOMOTEST"):
        d={"partnerCode":partner,"orderId":code+"ABC","requestId":code+"ABC","amount":amount,"orderInfo":"x","orderType":"momo_wallet","transId":trans,"resultCode":rc,"message":"m","payType":"qr","responseTime":1721720663942,"extraData":""}
        d["signature"]=momo_sig(RESULT,d) if sign else "0"*64; return d
    I=B+"/api/payments/momo/ipn"; post=lambda d: anon.post(I,data=d,headers=evil).status
    ck("MoMo IPN chữ ký sai -> 400, chưa có vé",post(ipn(code,sign=False))==400 and nt(code)==0)
    t=ipn(code,amount=1000); t["amount"]=PRICE; ck("MoMo IPN sửa số tiền sau khi ký -> 400",post(t)==400 and nt(code)==0)
    ck("MoMo IPN thất bại -> 204, chưa có vé",post(ipn(code,rc=1006,trans=110))==204 and nt(code)==0 and pay(code).startswith("FAILED"),pay(code))
    ck("MoMo IPN thành công -> 204, đúng 1 vé",post(ipn(code))==204 and nt(code)==1 and pay(code).startswith("SUCCESS|momo-111"),pay(code))
    ck("MoMo IPN gửi lại -> 204, vẫn 1 vé",post(ipn(code))==204 and nt(code)==1)
    pg.goto(B+"/pay/"+code,wait_until="load"); ck("trang đơn hiện Thanh toán thành công",wait_done(pg))
    c=book(); post(ipn(c,amount=1000,trans=120)); ck("MoMo trả sai số tiền (chữ ký đúng): không vé, vào mục cần kiểm tra",nt(c)==0 and pay(c).startswith("NEEDS_REVIEW"),pay(c))
    c=book(); pg.goto(B+"/payment/momo-return?"+urlencode(ipn(c,sign=False,trans=130)),wait_until="load")
    ck("MoMo quay về với chữ ký giả: báo không xác thực, không vé",wait_text(pg,"Không xác thực") and nt(c)==0)
    pg.goto(B+"/payment/momo-return?"+urlencode(ipn(c,trans=131)),wait_until="load")
    ck("MoMo quay về hợp lệ: xác nhận đơn, 1 vé",wait_done(pg) and nt(c)==1)
    results=[]
    c=book(); d=ipn(c,trans=140)
    import urllib.request, urllib.error
    def raw(): 
        try: results.append(urllib.request.urlopen(urllib.request.Request(I,data=json.dumps(d).encode(),headers={"Content-Type":"application/json"}),timeout=20).status)
        except Exception as e: results.append(str(e))
    ths=[threading.Thread(target=raw) for _ in range(8)]; [x.start() for x in ths]; [x.join() for x in ths]
    ck("8 IPN đến cùng lúc: chỉ phát 1 vé",nt(c)==1 and results==[204]*8,(nt(c),results))

    # ---------- ZaloPay ----------
    clean(); c=book(); r=create(c,"zalopay").json(); z=got["zalo"]
    ck("ZaloPay: mac tạo đơn khớp mac tính bằng Python",got["zalo_ok"] and r.get("url")==F+"/paypage/zalo",r)
    ck("ZaloPay: mã giao dịch dạng yymmdd_ mã đơn, tối đa 40 ký tự",len(z["app_trans_id"])<=40 and z["app_trans_id"][6]=="_" and z["app_trans_id"][7:18]==c,z["app_trans_id"])
    ck("ZaloPay: callback_url, redirecturl, số tiền, thời hạn >= 300 giây",z["callback_url"]==B+"/api/payments/zalopay/callback" and json.loads(z["embed_data"])["redirecturl"]==B+f"/pay/{c}?gw=zalopay" and z["amount"]==str(PRICE) and int(z["expire_duration_seconds"])>=300,z)
    def cb(code,amount=PRICE,key="key2",app=2553,zp=240000000000001):
        data=json.dumps({"app_id":app,"app_trans_id":"261128_"+code+"XYZ","amount":amount,"zp_trans_id":zp,"app_user":"shotties"}); return {"data":data,"mac":h256(key,data),"type":1}
    Z=B+"/api/payments/zalopay/callback"; zc=lambda d: anon.post(Z,data=d,headers=evil).json()["return_code"]
    ck("ZaloPay callback ký bằng key1 (sai) -> 2",zc(cb(c,key="key1"))==2 and nt(c)==0)
    ck("ZaloPay callback sai app_id -> 2",zc(cb(c,app=9999))==2 and nt(c)==0)
    ck("ZaloPay callback rác -> 2",zc({"data":5})==2 and nt(c)==0)
    ck("ZaloPay callback đúng -> 1, 1 vé",zc(cb(c))==1 and nt(c)==1 and pay(c).startswith("SUCCESS|zalopay-240000000000001"),pay(c))
    ck("ZaloPay callback gửi lại -> 1, vẫn 1 vé",zc(cb(c))==1 and nt(c)==1)
    post(ipn(c,trans=999))
    ck("trả thêm bằng MoMo sau khi đã trả ZaloPay: không thêm vé, ghi 'giao dịch thừa' để hoàn tiền",nt(c)==1 and "Giao dịch thừa momo-999" in pay(c) and sql("""select count(*) from "AuditLog" where action='PAYMENT_DUPLICATE'""")=="1",pay(c))

    # ---------- OnePAY ----------
    clean(); c=book(); u=create(c,"onepay").json()["url"]; q=dict(parse_qsl(urlparse(u).query,keep_blank_values=True))
    ck("OnePAY: URL trỏ cổng thử mặc định",u.startswith("https://mtf.onepay.vn/paygate/vpcpay.op?"),u[:60])
    ck("OnePAY: chữ ký khớp chữ ký tính bằng Python (khóa giải mã hex)",q["vpc_SecureHash"]==op_sig(q))
    ck("OnePAY: số tiền nhân 100, đủ tham số bắt buộc",q["vpc_Amount"]==str(PRICE*100) and q["vpc_MerchTxnRef"][:11]==c and all(q.get(k) for k in "vpc_Version vpc_Currency vpc_Command vpc_AccessCode vpc_Merchant vpc_Locale vpc_ReturnURL vpc_OrderInfo vpc_TicketNo AgainLink Title".split()),q)
    def op(code,rc="0",amount=PRICE*100,trans="555",merchant="TESTONEPAY"):
        d={"vpc_Merchant":merchant,"vpc_MerchTxnRef":code+"QQ","vpc_Amount":str(amount),"vpc_TxnResponseCode":rc,"vpc_TransactionNo":trans,"vpc_OrderInfo":code,"vpc_Message":"Giao dịch & thử = 1"}; d["vpc_SecureHash"]=op_sig(d); return d
    P=B+"/api/payments/onepay/ipn?"; og=lambda d: anon.get(P+urlencode(d)).text()
    bad=op(c); bad["vpc_Amount"]="100"; ck("OnePAY IPN bị sửa -> từ chối",og(bad).startswith("responsecode=0") and nt(c)==0)
    ck("OnePAY IPN thất bại -> đã nhận, không vé",og(op(c,rc="99",trans="554"))=="responsecode=1&desc=confirm-success" and nt(c)==0)
    ck("OnePAY IPN thành công -> trả đúng chuỗi xác nhận, 1 vé",og(op(c))=="responsecode=1&desc=confirm-success" and nt(c)==1)
    og(op(c)); ck("OnePAY IPN gửi lại -> vẫn 1 vé",nt(c)==1)
    c=book(); pg.goto(B+"/payment/onepay-return?"+urlencode(op(c,trans="600")),wait_until="load")
    ck("OnePAY quay về hợp lệ: xác nhận đơn",wait_done(pg) and nt(c)==1)
    c=book(); pg.goto(B+"/payment/onepay-return?"+urlencode(op(c,rc="99",trans="601")),wait_until="load")
    ck("OnePAY quay về thất bại: về trang đơn, báo chưa thành công",wait_text(pg,"chưa thành công") and nt(c)==0 and "/pay/"+c in pg.url,pg.url)
    sql(f"""update "Booking" set status='CANCELLED' where code='{c}'"""); sql(f"""update "TicketType" set held=held-1 where id='{tt}'""")

    clean(); c=book(); inj="1.1.1.1&vpc_TransactionNo=999&vpc_TxnResponseCode=0"
    u=C.post(B+"/api/payments/gateway/create",data={"code":c,"gateway":"onepay"},headers={"X-Forwarded-For":inj}).json()["url"]; q=dict(parse_qsl(urlparse(u).query,keep_blank_values=True))
    forged=dict(q); forged.update(vpc_TicketNo="1.1.1.1",vpc_TransactionNo="999",vpc_TxnResponseCode="0")
    r1=anon.get(P+urlencode(forged)); anon.get(B+"/payment/onepay-return?"+urlencode(forged))
    ck("TẤN CÔNG: nhét tham số qua X-Forwarded-For để giả kết quả OnePAY -> bị chặn, không có vé",q["vpc_TicketNo"]=="127.0.0.1" and r1.status==400 and nt(c)==0,(q["vpc_TicketNo"],r1.status,nt(c)))
    r2=anon.get(P+urlencode(q)); ck("dùng chính địa chỉ trả tiền làm kết quả -> bị từ chối",r2.status==400 and pay(c).startswith("PENDING"),pay(c))
    c2=book(); post(ipn(c2,amount=1000,trans=700)); pid=sql(f"""select p.id from "Payment" p join "Booking" b on b.id=p."bookingId" where b.code='{c2}'""")
    ap=page(ctx(os.environ["TOK_ADMIN"],1280)); ap.on("dialog",lambda d: d.accept("Đã chuyển trả khách")); ap.goto(B+"/admin/payments?x=1",wait_until="load"); ap.get_by_label("Lọc trạng thái").select_option("NEEDS_REVIEW")
    row=ap.locator("tr",has_text=c2); row.get_by_role("button",name="Đã hoàn tiền").click(); ap.wait_for_timeout(2500)
    ck("Admin đánh dấu đã hoàn khoản trả sai số tiền",pay(c2).startswith("REFUNDED") and "momo-700" in pay(c2),pay(c2))
    sql(f"""update "Booking" set status='CANCELLED' where code='{c}'"""); sql(f"""update "TicketType" set held=held-1 where id='{tt}'""")

    # ---------- Sơ đồ ghế: giao diện khách ----------
    sid=sql("""select t.id from "TicketType" t join "Event" e on e.id=t."eventId" where e.slug='edm-skyline-dn' and t.name='Khán đài'""")
    SEATS=B+f"/api/ticket-types/{sid}/seats"; m1=anon.get(SEATS).json()
    ck("API sơ đồ ghế công khai: 6 hàng x 12 ghế, chưa ai giữ",m1.get("rows")==6 and m1.get("perRow")==12 and m1.get("taken")==[],m1)
    pg.goto(B+"/events/edm-skyline-dn",wait_until="load"); pg.wait_for_timeout(1500); pg.get_by_role("button",name="Chọn ghế").click()
    pg.get_by_role("button",name="Ghế A1",exact=True).wait_for(timeout=8000)
    for s in ["A1","A2","A3","A4"]: pg.get_by_role("button",name="Ghế "+s,exact=True).click()
    pg.get_by_role("button",name="Ghế A5",exact=True).click(); ck("không chọn quá giới hạn mỗi tài khoản",wait_text(pg,"tối đa 4 vé") and pg.get_by_role("button",name="Ghế A5",exact=True).get_attribute("aria-pressed")=="false")
    for s in ["A3","A4"]: pg.get_by_role("button",name="Ghế "+s,exact=True).click()
    ck("chưa đồng ý điều khoản thì nút mua bị khóa",pg.get_by_role("button",name="Mua 2 vé đã chọn").is_disabled())
    ck("điện thoại 390px: trang không bị tràn ngang",pg.evaluate("document.documentElement.scrollWidth<=window.innerWidth"),pg.evaluate("document.documentElement.scrollWidth"))
    pg.get_by_label("Tôi đã đọc và đồng ý").check(); pg.get_by_role("region",name="Sơ đồ ghế Khán đài").scroll_into_view_if_needed(); pg.screenshot(path="/tmp/v25_seats_m.png")
    pg.get_by_role("button",name="Mua 2 vé đã chọn").click(); pg.wait_for_url("**/pay/SHT*",timeout=12000); sc=pg.url.split("/pay/")[1]
    ck("sau khi giữ, A1 và A2 báo đã có người",sorted(anon.get(SEATS).json()["taken"])==["A1","A2"])
    r=O.post(B+"/api/bookings",data={"acceptTerms":True,"ticketTypeId":sid,"quantity":2,"seats":["A3","A2"]}); ck("người khác lấy ghế đã giữ -> 400, nêu đúng ghế",r.status==400 and "A2" in r.json()["error"],r.text())
    ck("lần thử thất bại không giữ nhầm ghế A3",sorted(anon.get(SEATS).json()["taken"])==["A1","A2"])
    pg2=page(org); pg2.goto(B+"/events/edm-skyline-dn",wait_until="load"); pg2.wait_for_timeout(1500); pg2.get_by_role("button",name="Chọn ghế").click(); a1=pg2.get_by_role("button",name="Ghế A1 đã có người"); a1.wait_for(timeout=8000)
    ck("người khác thấy ghế A1 bị khóa trên sơ đồ",a1.is_disabled()); pg2.screenshot(path="/tmp/v25_seats_d.png",full_page=True)
    ph=pg.context.browser.new_context().new_page(); ph.goto(B+pg.context.request.get(B+"/api/bookings/"+pg.url.split("/pay/")[1].split("?")[0]).json()["demoQr"],wait_until="load")
    ph.get_by_role("button",name="Xác nhận thanh toán").click(); ph.get_by_role("heading",name="Thanh toán thành công").wait_for(timeout=10000); ph.context.close(); wait_done(pg)
    ts=[x for x in C.get(B+"/api/tickets").json() if x.get("seat")]; ck("vé mang số ghế A1, A2",sorted(x["seat"] for x in ts)==["A1","A2"],ts)
    first=sorted(ts,key=lambda x:x["seat"])[0]; pg.goto(B+"/tickets/"+first["code"],wait_until="load"); ck("màn hình vé hiện Ghế A1",wait_text(pg,"Ghế A1")); pg.screenshot(path="/tmp/v25_ticket.png")
    ck("PDF vé có số ghế tải được",C.get(B+f"/api/tickets/{first['code']}/pdf").body()[:5]==b"%PDF-")
    r=adm.post(B+"/api/staff/checkin",data={"code":first["code"]}).json(); ck("check-in trả kèm số ghế",r.get("ok") and r.get("seat")=="A1",r)

    # ---------- Sơ đồ ghế: tạo và sửa sự kiện ----------
    ev={"title":"Đêm ghế ngồi","city":"Huế","startsAt":"2027-06-01T12:00:00+07:00","description":"","schedule":"","rules":"","refundPolicy":"","submit":False,"zones":[{"name":"Khán đài","color":"#ff0000","capacity":100}],"ticketTypes":[{"name":"Ghế","priceVnd":100000,"total":20,"zone":"Khán đài","seatRows":2,"seatsPerRow":9}]}
    r=O.post(B+"/api/organizer/events",data=ev); ck("API: số lượng khác hàng x ghế bị từ chối",r.status==400 and "hàng" in r.json()["error"],r.text())
    ev["ticketTypes"][0].update(seatRows=27,seatsPerRow=1,total=27); ck("API: quá 26 hàng bị từ chối",O.post(B+"/api/organizer/events",data=ev).status==400)
    ev["ticketTypes"][0].update(seatRows=2,seatsPerRow=10,total=20); eid=O.post(B+"/api/organizer/events",data=ev).json()["id"]
    seats=lambda: sql(f"""select count(*)||'|'||coalesce(min(s.label),'')||'|'||coalesce(min(t.id),'') from "Seat" s join "TicketType" t on t.id=s."ticketTypeId" where t."eventId"='{eid}'""")
    s0=seats(); ck("API: tạo sự kiện sinh đúng 20 ghế",s0.startswith("20|A1|"),s0)
    ev["description"]="đổi mô tả"; ck("sửa nội dung: giữ nguyên ghế và mã loại vé",O.put(B+f"/api/organizer/events/{eid}",data=ev).status==200 and seats()==s0,seats())
    ev["ticketTypes"][0].update(seatRows=4,seatsPerRow=5); ok=O.put(B+f"/api/organizer/events/{eid}",data=ev).status==200
    ck("đổi sơ đồ (2x10 -> 4x5): tạo lại ghế",ok and seats().startswith("20|") and seats()!=s0 and sql(f"""select max(s.row) from "Seat" s join "TicketType" t on t.id=s."ticketTypeId" where t."eventId"='{eid}'""")=="3")
    pg3=page(org); pg3.goto(B+f"/organizer/events/{eid}/edit",wait_until="load"); pg3.wait_for_timeout(2000)
    if pg3.get_by_label("Tên sự kiện").count():
        for _ in range(4): pg3.get_by_role("button",name="Tiếp tục").click(); pg3.wait_for_timeout(250)
        ck("wizard tải lại đúng cấu hình ghế",pg3.get_by_label("Số hàng ghế").input_value()=="4" and pg3.get_by_label("Số ghế mỗi hàng").input_value()=="5")
        pg3.get_by_label("Số ghế mỗi hàng").fill("8"); ck("wizard tự tính số lượng = 32",pg3.get_by_label("Số lượng").input_value()=="32"); pg3.screenshot(path="/tmp/v25_wizard.png",full_page=True)
        pg3.get_by_role("button",name="Tiếp tục").click(); pg3.get_by_role("button",name="Lưu nháp").click(); pg3.wait_for_timeout(2500)
        ck("lưu qua wizard sinh 32 ghế",seats().startswith("32|"),seats())
    else: ck("mở được trang sửa sự kiện",False,pg3.url)
    ck("sơ đồ của sự kiện chưa publish không công khai",anon.get(B+f"/api/ticket-types/{seats().split('|')[2]}/seats").status==404)

    csvtxt=adm.get(B+"/api/organizer/events/"+sql("""select id from "Event" where slug='edm-skyline-dn'""")+"/attendees").text()
    ck("CSV người tham dự có cột Ghế",'Ghế' in csvtxt.splitlines()[0] and 'A1' in csvtxt,csvtxt[:200])
    # Tổ chức đổi sơ đồ đúng lúc khách đặt vé
    ev2=dict(ev,title="Đua sửa và đặt"); ev2["ticketTypes"]=[dict(ev["ticketTypes"][0],seatRows=2,seatsPerRow=5,total=10)]
    rid=O.post(B+"/api/organizer/events",data=ev2).json()["id"]; codes=[]; bad_=[]
    def hit(method,url,tok,body):
        rq=urllib.request.Request(url,data=json.dumps(body).encode(),method=method,headers={"Content-Type":"application/json","Cookie":"shotties_session="+tok,"Origin":B})
        try: return urllib.request.urlopen(rq,timeout=30).status
        except urllib.error.HTTPError as e: return e.code
    for i in range(10):
        sql(f"""update "Booking" set status='CANCELLED' where "ticketTypeId" in (select id from "TicketType" where "eventId"='{rid}') and status='PENDING'""")
        if int(sql(f"""select count(*) from "Booking" b join "TicketType" t on t.id=b."ticketTypeId" where t."eventId"='{rid}'""")):
            rid=O.post(B+"/api/organizer/events",data=ev2).json()["id"]
        sql(f"""update "Event" set status='PUBLISHED' where id='{rid}'""")
        t_=sql(f"""select id from "TicketType" where "eventId"='{rid}'"""); changed=dict(ev2); changed["ticketTypes"]=[dict(ev2["ticketTypes"][0],seatRows=5,seatsPerRow=2)]
        if i%2: changed=dict(ev2)  # xen kẽ để mỗi vòng đều đổi cấu trúc
        if sql(f"""select "seatRows" from "TicketType" where id='{t_}'""")==str(changed["ticketTypes"][0]["seatRows"]): changed["ticketTypes"]=[dict(ev2["ticketTypes"][0],seatRows=10,seatsPerRow=1)]
        out={}
        th=[threading.Thread(target=lambda: out.update(put=hit("PUT",B+f"/api/organizer/events/{rid}",os.environ["TOK_ORG"],changed))),
            threading.Thread(target=lambda: out.update(buy=hit("POST",B+"/api/bookings",os.environ["TOK_CUST"],{"acceptTerms":True,"ticketTypeId":t_,"quantity":1,"seats":["A1"]})))]
        [x.start() for x in th]; [x.join() for x in th]
        if out["put"] not in (200,409) or out["buy"] not in (200,201,400): bad_.append(out)
        codes.append((out["put"],out["buy"]))
    broken=sql("""select count(*) from "TicketType" t where t.held<0 or (t."seatRows" is not null and (select count(*) from "Seat" s where s."ticketTypeId"=t.id)<>t.total)""")
    ck("sửa sơ đồ cùng lúc đặt vé 10 lần: không lỗi 500, số ghế luôn khớp",not bad_ and broken=="0",(bad_,codes,broken))

    # ---------- Facebook ----------
    def me(c): r=c.request.get(B+"/api/profile"); return r.json() if r.status==200 else None
    f1=ctx(); a=page(f1); urls=[]; a.on("request",lambda r: urls.append(r.url))
    a.goto(B+"/login?next=/account/orders",wait_until="load"); btn=a.get_by_role("link",name="Đăng nhập bằng Facebook"); btn.wait_for(timeout=8000); a.screenshot(path="/tmp/v25_login.png")
    btn.click(); a.wait_for_url("**/account/orders",timeout=12000)
    u=me(f1); ck("Facebook: tạo tài khoản CUSTOMER mới và đăng nhập, về đúng trang next",u and u["email"]=="moi@fb.test" and u["role"]=="CUSTOMER" and u["facebookLinked"],u)
    ck("Facebook: hộp thoại nhận đúng client_id, redirect_uri, state",got["dialog"]["client_id"]=="123" and got["dialog"]["redirect_uri"]==B+"/api/auth/facebook/callback" and len(got["dialog"]["state"])>=32)
    ck("Facebook: gọi Graph kèm appsecret_proof đúng",fb["proof_ok"] is True)
    ck("Facebook: App Secret không xuất hiện ở phía trình duyệt",not any("fbsecret" in x for x in urls) and "fbsecret" not in a.content())
    def flow(c,path="/api/auth/facebook"):
        g=page(c); g.goto(B+path,wait_until="load"); g.wait_for_timeout(1500); return g
    f2=ctx(); g=flow(f2); ck("đăng nhập lại bằng cùng Facebook: không tạo tài khoản trùng",sql("""select count(*) from "User" where "facebookId"='fb-100'""")=="1" and me(f2)["email"]=="moi@fb.test")
    f3=ctx(); g=page(f3); g.goto(B+"/api/auth/facebook/callback?code=thecode&state=bia",wait_until="load"); ck("gọi thẳng callback không có cookie state: bị từ chối",wait_text(g,"không hợp lệ") and me(f3) is None)
    f4=ctx(); r=f4.request.get(B+"/api/auth/facebook",max_redirects=0); r2=f4.request.get(B+"/api/auth/facebook/callback?code=thecode&state=khac",max_redirects=0)
    ck("state không khớp cookie: bị từ chối, không có phiên","fb=state" in r2.headers.get("location","") and me(f4) is None,r2.headers.get("location"))
    sc_=r.headers.get("set-cookie",""); ck("cookie state: HttpOnly, SameSite=Lax",("HttpOnly" in sc_) and ("samesite=lax" in sc_.lower()),sc_[:120])
    fb.update(id="fb-200",email="cust@test.local"); f5=ctx(); g=flow(f5)
    ck("email trùng tài khoản có sẵn: KHÔNG tự gộp, hướng dẫn đăng nhập cách cũ",wait_text(g,"đã có tài khoản") and me(f5) is None and sql("""select coalesce("facebookId",'') from "User" where email='cust@test.local'""")=="")
    fb.update(id="fb-300",email="admin@test.local"); f5=ctx(); flow(f5); ck("không chiếm được tài khoản Admin bằng email Facebook",me(f5) is None)
    fb.update(id="fb-400",email=None); f6=ctx(); g=flow(f6); ck("Facebook không trả email: báo rõ, không tạo tài khoản",wait_text(g,"không chia sẻ email") and me(f6) is None)
    fb.update(id="fb-500",email="x@fb.test",app_id="999"); f7=ctx(); g=flow(f7); ck("token cấp cho app khác: bị từ chối",wait_text(g,"Không xác thực được") and me(f7) is None and sql("""select count(*) from "User" where email='x@fb.test'""")=="0"); fb["app_id"]="123"
    fb.update(id="fb-600",email="y@fb.test"); f8=ctx(); flow(f8,"/api/auth/facebook?next=//evil.example/x"); g=f8.pages[-1]; ck("next trỏ trang ngoài bị bỏ qua",g.url.startswith(B+"/") and "evil" not in g.url,g.url)
    # liên kết
    fb.update(id="fb-700",email="khac@fb.test"); g=page(cu); g.goto(B+"/account/profile",wait_until="load"); g.get_by_role("link",name="Liên kết tài khoản Facebook").click()
    ck("liên kết từ Hồ sơ thành công",wait_text(g,"Đã liên kết Facebook") and sql("""select "facebookId" from "User" where email='cust@test.local'""")=="fb-700")
    f9=ctx(); flow(f9); ck("sau khi liên kết, đăng nhập Facebook vào đúng tài khoản cũ",me(f9)["email"]=="cust@test.local")
    g.screenshot(path="/tmp/v25_profile.png",full_page=True)
    g.get_by_role("button",name="Hủy liên kết").click(); ck("chưa có mật khẩu thì không cho hủy liên kết",wait_text(g,"Hãy tạo mật khẩu trước"))
    g.get_by_label("Mật khẩu mới").fill("MatKhau#2026"); g.get_by_role("button",name="Cập nhật mật khẩu").click(); wait_text(g,"Đã cập nhật mật khẩu")
    g.get_by_role("button",name="Hủy liên kết").click(); ck("có mật khẩu thì hủy liên kết được",wait_text(g,"Đã hủy liên kết") and sql("""select coalesce("facebookId",'') from "User" where email='cust@test.local'""")=="")
    fb.update(id="fb-100"); g=page(org); g.goto(B+"/api/auth/facebook?link=1",wait_until="load"); ck("Facebook đã gắn tài khoản khác: không liên kết được",wait_text(g,"đã liên kết với một tài khoản SHOTTIES khác"))
    sql("""update "User" set locked=true where "facebookId"='fb-100'"""); f10=ctx(); g=flow(f10); ck("tài khoản bị khóa không đăng nhập được bằng Facebook",wait_text(g,"đã bị khóa") and me(f10) is None)
    ck("không có lỗi JavaScript trên các trang",not errs,errs)
    br.close()
srv.shutdown()
print("TỔNG:",len(res),"kiểm tra,",len([1 for n,o in res if not o]),"lỗi",[n for n,o in res if not o])
