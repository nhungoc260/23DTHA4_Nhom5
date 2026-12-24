"""E2E đăng nhập email, /events có lọc, tài khoản khách. Chạy sau smoke.py trên cùng server và database (cần TOK_CUST, TOK_ORG và server chạy với EVENTS_PAGE_SIZE=3)."""
import os
from playwright.sync_api import sync_playwright
B="http://localhost:3100"; res=[]
def ck(name, ok, info=""): res.append((name, ok)); print(("PASS " if ok else "FAIL ")+name+(" | "+str(info)[:140] if info else ""))
J=lambda **k: {"data":k}
with sync_playwright() as p:
    br=p.chromium.launch(); c=br.new_context(); api=c.request; em="nguoi.moi@test.local"
    r=api.post(B+"/api/auth/register",data={"name":"Người Mới","email":em,"password":"matkhau123"}); ck("đăng ký bằng email",r.status==200,r.text()[:80])
    ck("đăng ký trùng email bị từ chối",api.post(B+"/api/auth/register",data={"name":"X Y","email":em,"password":"matkhau123"}).status==409)
    ck("mật khẩu ngắn bị từ chối",api.post(B+"/api/auth/register",data={"name":"X Y","email":"a@test.local","password":"123"}).status==400)
    me=api.get(B+"/api/me").json(); ck("đăng ký xong đã đăng nhập (Customer)",bool(me) and me["role"]=="CUSTOMER",me)
    c2=br.new_context(); a2=c2.request; L=B+"/api/auth/login"
    ck("đăng nhập sai mật khẩu -> 401",a2.post(L,data={"email":em,"password":"saisaisai1"}).status==401)
    ck("đăng nhập đúng -> 200",a2.post(L,data={"email":em,"password":"matkhau123"}).status==200)
    ck("/api/me sau đăng nhập",(a2.get(B+"/api/me").json() or {}).get("name")=="Người Mới")
    f=a2.post(B+"/api/auth/forgot",data={"email":em}).json(); link=f.get("devLink"); ck("quên mật khẩu: có liên kết dev khi chưa cấu hình email",bool(link))
    f2=a2.post(B+"/api/auth/forgot",data={"email":"khongco@test.local"}).json(); ck("email không tồn tại: cùng thông báo, không lộ",f2.get("ok") is True and not f2.get("devLink") and f2.get("message")==f.get("message"))
    tok=link.split("token=")[1]; R=B+"/api/auth/reset"
    ck("đặt lại mật khẩu bằng token",a2.post(R,data={"token":tok,"password":"matkhaumoi456"}).status==200)
    ck("dùng lại token bị từ chối",a2.post(R,data={"token":tok,"password":"khac12345678"}).status==400)
    ck("mật khẩu cũ không còn dùng được",a2.post(L,data={"email":em,"password":"matkhau123"}).status==401)
    ck("mật khẩu mới dùng được",a2.post(L,data={"email":em,"password":"matkhaumoi456"}).status==200)
    a3=br.new_context().request; codes=[a3.post(L,data={"email":"rl@test.local","password":"saisaisai1"}).status for _ in range(7)]
    ck("quá 5 lần sai bị khóa tạm (429)",429 in codes,codes)
    # giao diện đăng nhập
    c4=br.new_context(); pg=c4.new_page(); pg.goto(B+"/login",wait_until="load"); pg.wait_for_timeout(1000)
    pg.fill("input[type=email]",em); pg.fill("input[type=password]","matkhaumoi456"); pg.get_by_role("button",name="Đăng nhập",exact=True).click(); pg.wait_for_url(B+"/",timeout=10000); pg.wait_for_timeout(1500)
    pg.get_by_role("button",name="Tài khoản của").click()
    ck("đăng nhập qua giao diện, menu tài khoản có Đăng xuất",pg.get_by_role("button",name="Đăng xuất").count()>0)
    # tài khoản
    ck("yêu thích: chưa đăng nhập -> 401",br.new_context().request.get(B+"/api/favorites").status==401)
    ev=c4.request.get(B+"/api/orders"); ck("đơn hàng của người mới: rỗng",ev.json()==[])
    cust=br.new_context(); cust.add_cookies([{"name":"shotties_session","value":os.environ["TOK_CUST"],"url":B}])
    od=cust.request.get(B+"/api/orders").json(); ck("khách cũ thấy đơn của mình (CONFIRMED)",len(od)>=1 and od[0]["status"]=="CONFIRMED",od[:1])
    ck("người mới không thấy đơn của người khác",all(o["code"]!=od[0]["code"] for o in c4.request.get(B+"/api/orders").json()))
    pgm=cust.new_page(); pgm.goto(B+"/",wait_until="load"); pgm.wait_for_timeout(1200); slug=pgm.locator("a[href^='/events/']").first.get_attribute("href").split("/")[-1]
    import re; evid=None
    for e in cust.request.get(B+"/api/favorites").json(): pass
    pe=cust.new_page(); pe.goto(B+"/events/"+slug,wait_until="load"); pe.wait_for_timeout(1500)
    pe.get_by_role("button",name="Lưu sự kiện").click(); pe.wait_for_timeout(1200)
    fv=cust.request.get(B+"/api/favorites").json(); ck("lưu yêu thích",len(fv)==1,fv); evid=fv[0]["id"]
    t=cust.request.post(B+"/api/favorites",data={"eventId":evid}).json(); ck("bấm lại thì bỏ lưu",t.get("favorite") is False)
    ck("hồ sơ: đổi tên",cust.request.patch(B+"/api/profile",data={"name":"Khách Đổi Tên"}).status==200 and cust.request.get(B+"/api/profile").json()["name"]=="Khách Đổi Tên")
    pw=c4.request.post(B+"/api/profile/password",data={"current":"sai","password":"matkhaumoi789"}); ck("đổi mật khẩu sai mật khẩu hiện tại bị từ chối",pw.status==400)
    ck("đổi mật khẩu đúng",c4.request.post(B+"/api/profile/password",data={"current":"matkhaumoi456","password":"matkhaumoi789"}).status==200)
    # /events
    g=lambda q: (lambda pgx: (pgx.goto(B+"/events"+q,wait_until="load"), pgx.wait_for_timeout(1200), pgx.inner_text("main"))[2])(cust.new_page())
    cards=lambda t: t.count("Đang mở bán")+t.count("Hết vé")
    t0=g(""); ck("/events: trang 1 có 3 thẻ và phân trang 1/2","Trang 1/2" in t0 and cards(t0)==3,cards(t0))
    t2=g("?page=2"); ck("/events: trang 2 có 1 sự kiện","Trang 2/2" in t2 and cards(t2)==1,cards(t2))
    ck("/events: lọc thành phố Huế","Sự kiện thử nghiệm" in g("?city=Huế") and "Neon Nights" not in g("?city=Huế"))
    ck("/events: từ khóa không khớp -> trạng thái trống","Không có sự kiện phù hợp" in g("?q=khongtontai"))
    tp=g("?min=700000"); ck("/events: lọc giá từ 700.000đ (không còn sự kiện 500.000đ)","Sự kiện thử nghiệm" not in tp and "Neon Nights" in tp)
    ck("/events: lọc đến ngày (trước 2027) chỉ còn Neon Nights","Neon Nights" in g("?to=2026-12-31") and "Indie Waves" not in g("?to=2026-12-31"))
    ck("/events: sắp xếp bán chạy đưa sự kiện đã bán lên đầu",g("?sort=popular").find("Neon Nights")<g("?sort=popular").find("Indie Waves"))
    br.close()
fl=[n for n,o in res if not o]; print("TỔNG:",len(res),"kiểm tra,",len(fl),"lỗi",fl)
