"""E2E v27: đơn đã đóng không hiện QR, hủy giữ vé, xác minh email (máy chủ SMTP giả ở cổng 3997), trang báo cáo 360px, ẩn nút Chat, trang báo lỗi.
Chạy sau smoke.py trên database sạch, cần TT_HUE, psql. Biến SMTP_* trỏ về 127.0.0.1:3997. Bước trang báo lỗi tạm đổi tên một bảng rồi đổi lại."""
import os, re, subprocess, socketserver, threading, email
from email import policy
from playwright.sync_api import sync_playwright
B="http://localhost:3100"; res=[]; MAILS=[]; FAIL=[False]
def ck(n,o,i=""): res.append((n,o)); print(("PASS " if o else "FAIL ")+n+(" | "+str(i)[:200] if i else ""),flush=True)
def sql(q): return subprocess.run(["psql","-h","localhost","-U","app","shotties_test","-Atq","-v","ON_ERROR_STOP=1","-c",q],capture_output=True,text=True,env=os.environ,check=True).stdout.strip()
class Smtp(socketserver.StreamRequestHandler):
    def say(self,s): self.wfile.write((s+"\r\n").encode())
    def handle(self):
        self.say("220 fake")
        while True:
            line=self.rfile.readline()
            if not line: return
            u=line.decode("latin1").strip().upper()
            if u.startswith("EHLO") or u.startswith("HELO"): self.say("250-fake"); self.say("250 AUTH PLAIN")
            elif u.startswith("AUTH"): self.say("235 ok")
            elif u=="DATA":
                if FAIL[0]: self.say("554 no"); continue
                self.say("354 go"); data=b""
                while True:
                    l=self.rfile.readline()
                    if l in (b".\r\n",b""): break
                    data+=l[1:] if l.startswith(b"..") else l
                MAILS.append(email.message_from_bytes(data,policy=policy.default)); self.say("250 ok")
            elif u=="QUIT": self.say("221 bye"); return
            else: self.say("250 ok")
socketserver.ThreadingTCPServer.allow_reuse_address=True
srv=socketserver.ThreadingTCPServer(("127.0.0.1",3997),Smtp); srv.daemon_threads=True; threading.Thread(target=srv.serve_forever,daemon=True).start()
def mails_to(a): return [m for m in MAILS if a in str(m["to"]) and "verify-email" in m.get_content()]
def link(m): return re.search(r"http\S+/verify-email\?token=[0-9a-f]+",m.get_content()).group(0)
tt=os.environ["TT_HUE"]
with sync_playwright() as p:
    br=p.chromium.launch(); errs=[]
    def ctx(t=None,w=390):
        c=br.new_context(viewport={"width":w,"height":844})
        if t: c.add_cookies([{"name":"shotties_session","value":t,"url":B}])
        c.on("page",lambda pg: pg.on("pageerror",lambda e: errs.append(str(e))))
        return c
    cu=ctx(os.environ["TOK_CUST"],360); C=cu.request; ad=ctx(os.environ["TOK_ADMIN"],360); A=ad.request; O=ctx(os.environ["TOK_ORG"],360); anon=ctx().request
    sql(f"""update "TicketType" set "maxPerUser"=50, total=100 where id='{tt}'""")
    held=lambda: int(sql(f"""select held from "TicketType" where id='{tt}'"""))
    new=lambda: C.post(B+"/api/bookings",data={"acceptTerms":True,"ticketTypeId":tt,"quantity":2}).json()["code"]
    info=lambda c: C.get(B+"/api/bookings/"+c).json()
    slug=sql(f"""select e.slug from "Event" e join "TicketType" t on t."eventId"=e.id where t.id='{tt}'""")
    pg=cu.new_page()
    def closed(code,title,name):
        j=info(code); ck(name+": API không trả mã QR hay cách thanh toán",not j["payable"] and not any(k in j for k in ["qrUrl","demo","vnpay","gateways"]),j)
        pg.goto(B+"/pay/"+code); pg.get_by_role("heading",name=title).wait_for(timeout=10000)
        ck(name+": trang không có QR, nút thanh toán hay nút hủy",pg.locator("img[alt='Mã QR chuyển khoản']").count()==0 and pg.get_by_role("button",name=re.compile("Thanh toán|Hủy giữ vé")).count()==0)
        ck(name+": có cảnh báo và link quay lại sự kiện",pg.get_by_text("Đừng chuyển tiền cho đơn này.").count()==1 and pg.get_by_role("link",name="Quay lại sự kiện để đặt lại").get_attribute("href")=="/events/"+slug)
        ck(name+": không tràn ngang ở 360px",pg.evaluate("document.documentElement.scrollWidth")<=360,pg.evaluate("document.documentElement.scrollWidth"))
    h0=held(); code=new()
    ck("đơn đang giữ: vẫn có QR",info(code)["payable"] and "qrUrl" in info(code))
    pg.goto(B+"/pay/"+code); pg.get_by_role("button",name="Hủy giữ vé").wait_for(timeout=10000)
    pg.get_by_role("button",name="Hủy giữ vé").click(); pg.get_by_role("button",name="Không hủy").click()
    ck("bấm Không hủy: đơn giữ nguyên",info(code)["status"]=="PENDING" and held()==h0+2)
    U=B+f"/api/bookings/{code}/cancel"
    ck("chưa đăng nhập không hủy được (401)",anon.post(U).status==401)
    ck("người khác không hủy được (404)",A.post(U).status==404 and info(code)["status"]=="PENDING")
    ck("yêu cầu hủy từ trang web khác bị chặn (403)",C.post(U,headers={"Origin":"http://evil.example"}).status==403 and info(code)["status"]=="PENDING")
    pg.screenshot(path="/tmp/v27_pay.png",full_page=True)
    pg.get_by_role("button",name="Hủy giữ vé").click(); pg.get_by_role("button",name="Đồng ý hủy").click(); pg.get_by_role("heading",name="Đơn đã bị hủy").wait_for(timeout=10000)
    ck("hủy qua giao diện: trả lại 2 vé đang giữ",held()==h0)
    ck("hủy lần nữa: 409, số vé không đổi",C.post(U).status==409 and held()==h0)
    closed(code,"Đơn đã bị hủy","đã hủy"); pg.screenshot(path="/tmp/v27_cancelled.png",full_page=True)
    code=new(); sql(f"""update "Booking" set "expiresAt"=now() at time zone 'utc' - interval '1 minute' where code='{code}'""")
    ck("quá giờ giữ nhưng tác vụ dọn chưa chạy: báo EXPIRED",info(code)["status"]=="EXPIRED")
    closed(code,"Đơn đã hết hạn giữ vé","hết hạn")
    code=new(); assert C.post(B+"/api/payments/demo",data={"code":code,"outcome":"success"}).ok
    ck("đã thanh toán: không trả QR, không hủy được",not info(code)["payable"] and "qrUrl" not in info(code) and C.post(B+f"/api/bookings/{code}/cancel").status==409)
    pid=sql(f"""select p.id from "Payment" p join "Booking" b on b.id=p."bookingId" where b.code='{code}'""")
    ck("Admin đánh dấu hoàn tiền",A.post(B+"/api/admin/payments/"+pid,data={"action":"refund","reason":"thử v27"}).ok)
    closed(code,"Đơn đã được hoàn tiền","đã hoàn tiền"); pg.screenshot(path="/tmp/v27_refunded.png",full_page=True)

    code=new(); sql(f"""update "Payment" set status='NEEDS_REVIEW', "providerTxId"='V27-{code}' where "bookingId"=(select id from "Booking" where code='{code}')""")
    pg.goto(B+"/pay/"+code); pg.get_by_text("Giao dịch cần kiểm tra thủ công").wait_for(timeout=10000)
    ck("tiền đã về, đang chờ kiểm tra: ẩn nút hủy và API từ chối",pg.get_by_role("button",name="Hủy giữ vé").count()==0 and C.post(B+f"/api/bookings/{code}/cancel").status==409 and info(code)["status"]=="PENDING")

    # --- Xác minh email ---
    em="moi27@test.local"; users=lambda: int(sql(f"""select count(*) from "User" where email='{em}'"""))
    nc=ctx(); q=nc.new_page(); q.goto(B+"/register",wait_until="networkidle")
    q.get_by_label("Họ tên").fill("Người Mới"); q.get_by_label("Email").fill(em); q.get_by_label("Mật khẩu").fill("matkhau-moi-27"); q.get_by_role("button",name="Đăng ký").click()
    q.get_by_role("heading",name="Kiểm tra email của bạn").wait_for(timeout=10000)
    ck("đăng ký: gửi đúng 1 thư, chưa tạo tài khoản, chưa đăng nhập",len(mails_to(em))==1 and users()==0 and not [c for c in nc.cookies() if c["name"]=="shotties_session"])
    ck("web thật không trả liên kết xác minh trong phản hồi",q.get_by_role("link",name="mở liên kết xác minh").count()==0)
    ck("thư không chứa họ tên người đăng ký",all("Người Mới" not in m.get_content() for m in mails_to(em)))
    q.screenshot(path="/tmp/v27_checkmail.png",full_page=True)
    r=nc.request.post(B+"/api/auth/login",data={"email":em,"password":"matkhau-moi-27"}); ck("đăng nhập khi chưa xác minh: nhắc mở email",r.status==403 and "chưa được xác minh" in r.json()["error"],r.text())
    r=nc.request.post(B+"/api/auth/login",data={"email":em,"password":"sai-sai-sai"}); ck("sai mật khẩu: không tiết lộ email đang chờ",r.status==401,r.text())
    L=link(mails_to(em)[0]); ck("liên kết dùng APP_URL",L.startswith(B+"/verify-email"))
    q.goto(L,wait_until="networkidle"); ck("chỉ mở liên kết (GET) thì chưa kích hoạt",users()==0)
    q.get_by_label("Mật khẩu").fill("khong-phai-mk-nay"); q.get_by_role("button",name="Hoàn tất đăng ký").click(); q.get_by_text("Mật khẩu không đúng với lần đăng ký này").wait_for(timeout=10000)
    ck("sai mật khẩu ở trang xác minh: chưa tạo tài khoản",users()==0)
    q.screenshot(path="/tmp/v27_verify.png",full_page=True)
    q.get_by_label("Mật khẩu").fill("matkhau-moi-27"); q.get_by_role("button",name="Hoàn tất đăng ký").click(); q.wait_for_url(B+"/",timeout=10000)
    me=nc.request.get(B+"/api/profile")
    ck("đúng mật khẩu: tạo tài khoản CUSTOMER và đăng nhập",users()==1 and me.ok and me.json()["role"]=="CUSTOMER",me.text())
    tok=L.split("token=")[1]
    ck("liên kết đã dùng thì không dùng lại được",anon.post(B+"/api/auth/register/verify",data={"token":tok,"password":"matkhau-moi-27"}).status==400)
    ck("email đã có tài khoản: đăng ký bị từ chối",anon.post(B+"/api/auth/register",data={"name":"Ai Đó","email":em,"password":"matkhau123"}).status==409)
    st=[anon.post(B+"/api/auth/register",data={"name":"Spam","email":"nan27@test.local","password":"matkhau123"}).status for _ in range(5)]
    ck("một email chỉ nhận tối đa 3 thư mỗi giờ",st==[200,200,200,429,429] and len(mails_to("nan27@test.local"))==3,st)
    FAIL[0]=True; r=anon.post(B+"/api/auth/register",data={"name":"Lỗi Thư","email":"loi27@test.local","password":"matkhau123"}); FAIL[0]=False
    ck("gửi thư lỗi: báo 503, không lưu yêu cầu, không tạo tài khoản",r.status==503 and sql("""select count(*) from "PendingRegistration" where email='loi27@test.local'""")=="0" and sql("""select count(*) from "User" where email='loi27@test.local'""")=="0",r.text())
    ap=ad.new_page(); ap.goto(B+"/admin/settings"); ap.get_by_text("Xác minh email khi đăng ký:").wait_for(timeout=10000)
    ck("Admin thấy trạng thái Đang bật",ap.get_by_text("Đang bật").count()==1)

    # --- Giao diện nhỏ ---
    ap.goto(B+"/admin/reports",wait_until="networkidle"); ap.get_by_role("heading",name="Báo cáo tổng quan").wait_for(timeout=10000)
    w=ap.evaluate("document.documentElement.scrollWidth"); ck("báo cáo Admin không tràn ngang ở 360px",w<=360,w); ap.screenshot(path="/tmp/v27_reports.png",full_page=True)
    chat=lambda page: page.get_by_role("button",name=re.compile("Chat$"))
    for who,path in [(ad,"/admin"),(ad,"/admin/users"),(O,"/organizer"),(O,"/organizer/reports")]:
        x=who.new_page(); x.goto(B+path,wait_until="networkidle"); ck("ẩn nút Chat ở "+path,chat(x).count()==0); x.close()
    for path in ["/","/events/"+slug,"/become-organizer"]:
        x=cu.new_page(); x.goto(B+path,wait_until="networkidle"); ck("vẫn có nút Chat ở "+path,chat(x).count()==1); x.close()

    # --- Trang báo lỗi: làm hỏng tạm một bảng để trang máy chủ phát sinh lỗi ---
    sql('alter table "Event" rename to "Event_tam"')
    try:
        x=ctx(w=360).new_page(); x.goto(B+"/events/"+slug); x.get_by_role("heading",name="Đã xảy ra lỗi").wait_for(timeout=10000)
        ck("lỗi bất ngờ: hiện trang báo lỗi tiếng Việt, có nút Thử lại",x.get_by_role("button",name="Thử lại").count()==1)
        x.screenshot(path="/tmp/v27_error.png",full_page=True); errs.clear() # lỗi cố ý tạo ra
    finally: sql('alter table "Event_tam" rename to "Event"')
    ck("không có lỗi JavaScript",not errs,errs); br.close()
srv.shutdown()
print("TỔNG:",len(res),"kiểm tra,",len([1 for n,o in res if not o]),"lỗi",[n for n,o in res if not o])
