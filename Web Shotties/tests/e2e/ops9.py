"""E2E: Admin đổi tài khoản nhận tiền. Chạy sau smoke.py trên database sạch, cần TT_HUE, psql. Ảnh QR từ img.vietqr.io không tải được trong môi trường thử: chỉ kiểm tra địa chỉ ảnh."""
import os, subprocess
from playwright.sync_api import sync_playwright
B="http://localhost:3100"; res=[]
def ck(n,o,i=""): res.append((n,o)); print(("PASS " if o else "FAIL ")+n+(" | "+str(i)[:200] if i else ""),flush=True)
def sql(q): return subprocess.run(["psql","-h","localhost","-U","app","shotties_test","-Atq","-c",q],capture_output=True,text=True,env=os.environ,check=True).stdout.strip()
tt=os.environ["TT_HUE"]; URL=B+"/api/admin/bank"; PW="QuanTri#2026"
with sync_playwright() as p:
    br=p.chromium.launch(); errs=[]
    def ctx(t=None,w=390):
        c=br.new_context(viewport={"width":w,"height":844})
        if t: c.add_cookies([{"name":"shotties_session","value":t,"url":B}])
        return c
    ad=ctx(os.environ["TOK_ADMIN"]); A=ad.request; C=ctx(os.environ["TOK_CUST"]).request; anon=ctx().request
    sql("""delete from "SystemSetting" where key='bankAccount'"""); sql("""delete from "RateLimit" where key like 'bank:%'"""); sql("""update "User" set "passwordHash"=null where email='admin@test.local'""")
    sql(f"""update "TicketType" set "maxPerUser"=50 where id='{tt}'""")
    code=C.post(B+"/api/bookings",data={"acceptTerms":True,"ticketTypeId":tt,"quantity":1}).json()["code"]
    qr=lambda: C.get(B+"/api/bookings/"+code).json()["qrUrl"]
    q0=qr(); ck("chưa đổi: QR dùng tài khoản trong biến môi trường","/970423-0123456789-" in q0,q0)
    body=lambda **k: dict({"bin":"970436","accountNo":"1020304050","password":PW,"verified":True},**k)
    ck("chưa đăng nhập: không xem (401), không đổi (401)",anon.get(URL).status==401 and anon.put(URL,data=body()).status==401)
    ck("khách thường: không xem, không đổi (403)",C.get(URL).status==403 and C.put(URL,data=body()).status==403)
    r=A.put(URL,data=body()); ck("Admin chưa có mật khẩu: không đổi được",r.status==400 and "chưa có mật khẩu" in r.json()["error"],r.text())
    pg=ad.new_page(); pg.on("pageerror",lambda e: errs.append(str(e))); pg.goto(B+"/admin/settings",wait_until="load")
    sec=pg.get_by_role("region",name="Tài khoản nhận tiền"); sec.get_by_text("0123456789").wait_for(timeout=10000)
    ck("giao diện hướng dẫn tạo mật khẩu trước",sec.get_by_role("link",name="Hồ sơ").count()==1 and sec.get_by_role("button",name="Đổi tài khoản").count()==0)
    assert A.post(B+"/api/profile/password",data={"password":PW}).status==200
    r=A.put(URL,data=body(password="sai-mat-khau")); ck("sai mật khẩu: 403, tài khoản giữ nguyên",r.status==403 and qr()==q0,r.text())
    ck("chưa xác nhận đã quét thử: từ chối",A.put(URL,data=body(verified=False)).status==400)
    ck("mã BIN sai: từ chối",A.put(URL,data=body(bin="123456")).status==400)
    ck("số tài khoản chứa ký tự lạ: từ chối",all(A.put(URL,data=body(accountNo=x)).status==400 for x in ["12345","1234567?amount=1","../../x123","1"*20]))
    ck("yêu cầu từ trang web khác bị chặn (403)",A.put(URL,data=body(),headers={"Origin":"https://trang-la.example"}).status==403 and qr()==q0)
    pg.reload(wait_until="load"); sec.get_by_role("button",name="Đổi tài khoản").click()
    sec.get_by_label("Ngân hàng").select_option("970436"); sec.get_by_label("Số tài khoản mới").fill("1020 3040 50")
    ck("chưa tạo QR thử thì chưa có nút Lưu",sec.get_by_role("button",name="Lưu tài khoản mới").count()==0)
    sec.get_by_role("button",name="Tạo mã QR thử").click(); src=sec.get_by_alt_text("Mã QR thử của tài khoản mới").get_attribute("src")
    ck("QR thử trỏ đúng tài khoản mới",'/970436-1020304050-qr_only.png' in src,src)
    sec.get_by_label("Mật khẩu của bạn").fill(PW); ck("chưa tích xác nhận thì nút Lưu bị khóa",sec.get_by_role("button",name="Lưu tài khoản mới").is_disabled())
    sec.get_by_label("Tôi đã quét thử").check(); sec.get_by_label("Số tài khoản mới").fill("1020304051")
    ck("sửa số sau khi quét thử: phải quét lại",sec.get_by_role("button",name="Lưu tài khoản mới").count()==0)
    sec.get_by_label("Số tài khoản mới").fill("1020304050"); sec.get_by_role("button",name="Tạo mã QR thử").click(); sec.get_by_label("Tôi đã quét thử").check()
    pg.screenshot(path="/tmp/v25_bank.png",full_page=True); ck("điện thoại 390px: không tràn ngang",pg.evaluate("document.documentElement.scrollWidth<=window.innerWidth"))
    sec.get_by_role("button",name="Lưu tài khoản mới").click(); sec.get_by_text("Đã đổi tài khoản nhận tiền").wait_for(timeout=10000); sec.get_by_text("Vietcombank · 1020304050").wait_for(timeout=10000)
    ck("lưu qua giao diện: hiện tài khoản mới",sec.get_by_text("Đã lưu từ trang Admin").count()==1)
    q1=qr(); ck("đơn đang chờ nhận QR tài khoản mới ngay, không cần khởi động lại","/970436-1020304050-" in q1 and "0123456789" not in q1 and f"addInfo={code}" in q1,q1)
    ck("khách vẫn không nhận số tài khoản dạng chữ",sorted(C.get(B+"/api/bookings/"+code).json().keys()).count("accountNo")==0)
    log=sql("""select detail from "AuditLog" where action='BANK_UPDATE'"""); ck("nhật ký ghi tài khoản cũ và mới, không ghi mật khẩu","0123456789" in log and "1020304050" in log and PW not in log,log)
    ck("lần sai mật khẩu cũng được ghi",sql("""select count(*) from "AuditLog" where action='BANK_UPDATE_DENIED'""")=="1")
    ck("mọi Admin nhận thông báo",sql("""select count(*) from "Notification" where title='Đổi tài khoản nhận tiền'""")==sql("""select count(*) from "User" where role='ADMIN' and not locked"""))
    sql("""delete from "RateLimit" where key like 'bank:%'""")
    st=[A.put(URL,data=body(password="do-mat-khau",accountNo="5555555555")).status for _ in range(7)]
    ck("dò mật khẩu bị giới hạn (429), kể cả sau đó nhập đúng",st[:5]==[403]*5 and st[5:]==[429,429] and A.put(URL,data=body(accountNo="5555555555")).status==429 and "/970436-1020304050-" in qr(),st)
    sql("""delete from "SystemSetting" where key='bankAccount'""")
    ck("không có lỗi JavaScript",not errs,errs); br.close()
print("TỔNG:",len(res),"kiểm tra,",len([1 for n,o in res if not o]),"lỗi",[n for n,o in res if not o])
