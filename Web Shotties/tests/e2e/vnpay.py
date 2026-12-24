"""E2E VNPay: chữ ký tính độc lập bằng Python (không dùng mã TypeScript). Server cần VNPAY_TMN_CODE=TESTCODE, VNPAY_HASH_SECRET=BIMAT123, APP_URL=http://localhost:3100. Chạy sau smoke.py (cần sự kiện 'Sự kiện thử nghiệm') và TT_HUE."""
import os, hmac, hashlib
from urllib.parse import quote_plus, urlparse, parse_qsl, urlencode
from playwright.sync_api import sync_playwright
B="http://localhost:3100"; SECRET=b"BIMAT123"; res=[]
def ck(n,o,i=""): res.append((n,o)); print(("PASS " if o else "FAIL ")+n+(" | "+str(i)[:150] if i else ""))
def sig(p): return hmac.new(SECRET,"&".join(f"{quote_plus(k)}={quote_plus(p[k])}" for k in sorted(p)).encode(),hashlib.sha512).hexdigest()
def signed(p): return {**p,"vnp_SecureHash":sig(p)}
def ret(b,amount,ok=True,ref_suffix="RET01"): return {"vnp_TmnCode":"TESTCODE","vnp_Amount":str(amount),"vnp_TxnRef":b+ref_suffix,"vnp_TransactionNo":"9"+b[-6:]+ref_suffix[-2:],"vnp_ResponseCode":"00" if ok else "24","vnp_TransactionStatus":"00" if ok else "02","vnp_BankCode":"NCB","vnp_PayDate":"20261124100500"}
with sync_playwright() as p:
    br=p.chromium.launch()
    def ctx(t): c=br.new_context(); c.add_cookies([{"name":"shotties_session","value":t,"url":B}]); return c
    cu=ctx(os.environ["TOK_CUST"]); C=cu.request; O=ctx(os.environ["TOK_ORG"]).request; anon=br.new_context().request
    def book(): return C.post(B+"/api/bookings",data={"acceptTerms":True,"ticketTypeId":os.environ["TT_HUE"],"quantity":1}).json()["code"]
    def tickets(code): return [t for t in C.get(B+"/api/tickets").json()]
    code=book(); d=C.get(B+"/api/bookings/"+code).json(); ck("API đơn báo VNPay đã cấu hình",d["vnpay"] is True)
    ck("người khác không tạo được URL VNPay cho đơn này (404)",O.post(B+"/api/payments/vnpay/create",data={"code":code}).status==404)
    ck("chưa đăng nhập không tạo được URL (401)",anon.post(B+"/api/payments/vnpay/create",data={"code":code}).status==401)
    # giao diện: bấm nút VNPay
    pg=cu.new_page(); urls=[]; pg.on("request",lambda r: urls.append(r.url) if "vnpayment" in r.url else None)
    pg.goto(B+"/pay/"+code,wait_until="load"); pg.wait_for_timeout(1800); btn=pg.get_by_role("button",name="Thanh toán qua VNPay"); ck("trang thanh toán có nút VNPay",btn.count()==1)
    ck("đồng hồ giữ vé hiện thời gian còn lại ngay khi mở trang (không phải 0:00)","Giữ vé còn 0:00" not in pg.inner_text("body") and "Giữ vé còn" in pg.inner_text("body"),pg.inner_text("body")[:200].replace("\n"," "))
    pg.route("**/*vnpayment.vn/**",lambda r: r.abort()); btn.click(); pg.wait_for_timeout(2500)
    u=urls[0] if urls else ""; q=dict(parse_qsl(urlparse(u).query)); h=q.pop("vnp_SecureHash",None)
    ck("trình duyệt chuyển sang URL VNPay sandbox",u.startswith("https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?"),u[:80])
    ck("URL: số tiền nhân 100, mã đơn trong TxnRef",q.get("vnp_Amount")==str(500000*100) and q.get("vnp_TxnRef","")[:11]==code and q.get("vnp_TmnCode")=="TESTCODE")
    ck("chữ ký của URL khớp với chữ ký tính độc lập bằng Python",h==sig(q),h)
    ck("hạn thanh toán VNPay khớp hạn giữ vé",len(q.get("vnp_ExpireDate",""))==14 and q["vnp_ExpireDate"]>q["vnp_CreateDate"])
    amt=500000*100
    # IPN
    I=B+"/api/payments/vnpay/ipn?"; g=lambda p: anon.get(I+urlencode(p)).json()["RspCode"]
    ck("IPN chữ ký sai -> 97",g(ret(code,amt))=="97")
    ck("IPN sai số tiền -> 04",g(signed(ret(code,amt-100)))=="04")
    ck("IPN không có đơn -> 01",g(signed(ret("SHTKHONGCO1",amt)))=="01")
    ck("IPN thất bại -> 00, chưa có vé, đơn vẫn chờ",g(signed(ret(code,amt,ok=False)))=="00" and C.get(B+"/api/orders").json()[0]["status"]=="PENDING")
    # trang quay về: tampering và thành công
    pg2=cu.new_page(); bad=urlencode({**ret(code,amt),"vnp_SecureHash":"0"*128}); pg2.goto(B+"/payment/vnpay-return?"+bad,wait_until="load"); pg2.wait_for_timeout(1200)
    ck("trang quay về với chữ ký giả: báo không xác thực, không có vé","Không xác thực" in pg2.inner_text("body") and not [t for t in tickets(code) if t["status"]=="VALID"])
    pg3=cu.new_page(); pg3.goto(B+"/payment/vnpay-return?"+urlencode(signed(ret(code,amt,ref_suffix="RET02"))),wait_until="load"); 
    try: pg3.get_by_text("Thanh toán thành công").first.wait_for(timeout=12000)
    except Exception: pass
    ck("quay về thành công: chuyển về trang đơn và hiện Thanh toán thành công","/pay/"+code in pg3.url and "Thanh toán thành công" in pg3.inner_text("body"),pg3.url)
    n1=len([t for t in tickets(code) if t["status"]=="VALID"]); ck("đã phát hành đúng 1 vé",n1==1,n1)
    ck("IPN gọi sau khi đã xác nhận -> 02, không thêm vé",g(signed(ret(code,amt,ref_suffix="RET02")))=="02" and len([t for t in tickets(code) if t["status"]=="VALID"])==1)
    pg3.goto(B+"/payment/vnpay-return?"+urlencode(signed(ret(code,amt,ref_suffix="RET02"))),wait_until="load"); pg3.wait_for_timeout(2000)
    ck("mở lại trang quay về không tạo vé trùng",len([t for t in tickets(code) if t["status"]=="VALID"])==1)
    # đơn thứ hai: quay về thất bại
    c2=book(); pg4=cu.new_page(); pg4.goto(B+"/payment/vnpay-return?"+urlencode(signed(ret(c2,amt,ok=False))),wait_until="load"); 
    try: pg4.get_by_role("button",name="Thanh toán qua VNPay").wait_for(timeout=12000)
    except Exception: pass
    ck("quay về thất bại: về trang đơn, báo chưa thành công, nút thử lại","/pay/"+c2 in pg4.url and "chưa thành công" in pg4.inner_text("body") and pg4.get_by_role("button",name="Thanh toán qua VNPay").count()==1)
    ck("quay về thất bại: không phát hành vé",len([t for t in tickets(c2) if t["status"]=="VALID"])==1)
    pg4.screenshot(path="/tmp/vnpay_failed.png")
    br.close()
print("TỔNG:",len(res),"kiểm tra,",len([1 for n,o in res if not o]),"lỗi",[n for n,o in res if not o])
