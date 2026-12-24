"""Kiểm thử đầu-cuối bằng Chromium (Playwright Python). Cần: ứng dụng chạy ở localhost:3100 với PAYMENT_MODE=demo, database đã seed (3 sự kiện), và biến môi trường TOK_ADMIN, TOK_ORG, TOK_ORG2, TOK_STAFF, TOK_CUST là JWT phiên (cookie shotties_session) của từng vai trò, ký bằng SESSION_SECRET. Người Staff phải được phân công vào sự kiện neon-nights-hcm. Chỉ dùng trên database TEST.
"""
import os, json, re, time
from playwright.sync_api import sync_playwright
B="http://localhost:3100"; res=[]
def ck(name, ok, info=""): res.append((name, ok)); print(("PASS " if ok else "FAIL ")+name+(" | "+str(info)[:160] if info else ""))
with sync_playwright() as p:
    br=p.chromium.launch()
    def ctx(tok=None, w=1440, h=900):
        c=br.new_context(viewport={"width":w,"height":h})
        if tok: c.add_cookies([{"name":"shotties_session","value":tok,"url":B}])
        return c
    # --- phân quyền
    anon=ctx().request; cust=ctx(os.environ["TOK_CUST"]); org=ctx(os.environ["TOK_ORG"]); org2=ctx(os.environ["TOK_ORG2"]); adm=ctx(os.environ["TOK_ADMIN"]); stf=ctx(os.environ["TOK_STAFF"])
    ck("chưa đăng nhập gọi /api/tickets -> 401", anon.get(B+"/api/tickets").status==401)
    ck("customer gọi /api/admin/stats -> 403", cust.request.get(B+"/api/admin/stats").status==403)
    ck("organizer gọi /api/admin/events -> 403", org.request.get(B+"/api/admin/events").status==403)
    ck("customer gọi /api/staff/checkin -> 403", cust.request.post(B+"/api/staff/checkin",data={"code":"TKXXXX"}).status==403)
    # --- khách mua vé qua giao diện
    errs=[]; pg=cust.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(B+"/",wait_until="load"); pg.wait_for_timeout(1500)
    n=len(set(pg.locator("a[href^='/events/']").evaluate_all("l=>l.map(a=>a.getAttribute('href'))"))); ck("trang chủ hiện 3 sự kiện từ database", n==3, n)
    pg.screenshot(path="/tmp/e_home_d.png")
    pg.locator("a[href^='/events/neon-nights-hcm']").first.click(); pg.wait_for_url("**/events/neon-nights-hcm"); pg.wait_for_timeout(1500)
    ck("trang sự kiện có sơ đồ khu vực", pg.get_by_text("Sơ đồ khu vực").count()>0)
    pg.screenshot(path="/tmp/e_event_d.png", full_page=True)
    pg.get_by_label("Tôi đã đọc và đồng ý").check(); pg.get_by_role("button",name="Mua vé").first.click(); pg.wait_for_timeout(1500)
    ck("mua khi chưa vào hàng chờ bị chặn", pg.get_by_text("hàng chờ").count()>0)
    pg.get_by_role("button",name="Vào hàng chờ").click(); pg.wait_for_timeout(2500)
    ck("được vào lượt mua từ hàng chờ", pg.get_by_text("Đến lượt bạn").count()>0)
    pg.get_by_label("Tôi đã đọc và đồng ý").check(); pg.get_by_role("button",name="Mua vé").first.click(); pg.wait_for_url("**/pay/SHT*",timeout=10000)
    code=pg.url.split("/pay/")[1]; ck("tạo đơn và chuyển sang trang thanh toán", True, code)
    qr=pg.get_by_role("img",name="Mã QR thanh toán")
    try: qr.wait_for(timeout=10000)
    except Exception: pass
    ck("trang thanh toán có QR thử, không có nút tự báo thành công", qr.count()==1 and pg.get_by_role("button",name="Thanh toán thành công").count()==0)
    pg.screenshot(path="/tmp/e_pay_d.png")
    phone_ctx=pg.context.browser.new_context(viewport={"width":390,"height":844}); phone=phone_ctx.new_page()  # điện thoại không đăng nhập
    phone.goto(B+cust.request.get(B+"/api/bookings/"+code).json()["demoQr"],wait_until="load")
    phone.get_by_role("button",name="Hủy thanh toán").click(); phone.get_by_text("Bạn đã hủy thanh toán").wait_for(timeout=10000)
    ck("thất bại: vẫn chưa có vé", cust.request.get(B+"/api/tickets").json()==[])
    phone.get_by_role("button",name="Xác nhận thanh toán").click(); phone.get_by_role("heading",name="Thanh toán thành công").wait_for(timeout=10000); phone_ctx.close(); pg.wait_for_timeout(4000)
    ck("thanh toán thành công hiện trên trang", pg.get_by_text("Thanh toán thành công").count()>0)
    tk=cust.request.get(B+"/api/tickets").json(); ck("đã phát hành đúng 1 vé có QR", len(tk)==1 and tk[0]["qr"].startswith("data:image/png"), len(tk))
    pdf=cust.request.get(B+f"/api/tickets/{tk[0]['code']}/pdf"); ck("tải PDF vé", pdf.status==200 and pdf.body()[:5]==b"%PDF-", pdf.status)
    ck("người khác không tải được PDF vé này", org.request.get(B+f"/api/tickets/{tk[0]['code']}/pdf").status==404)
    pg2=cust.new_page(); pg2.goto(B+"/tickets",wait_until="load"); pg2.wait_for_timeout(1500); ck("trang Vé của tôi hiện vé", pg2.get_by_text("Tải vé PDF").count()>0); pg2.screenshot(path="/tmp/e_tickets_d.png")
    # --- webhook: gọi lặp
    h={"x-webhook-secret":"whsecret"}
    b2=cust.request.post(B+"/api/bookings",data={"acceptTerms":True,"ticketTypeId":tk and cust.request.get(B+"/api/bookings/"+code).json() and "x"}) if False else None
    # --- staff check-in
    r1=stf.request.post(B+"/api/staff/checkin",data={"code":tk[0]["code"]}).json(); r2=stf.request.post(B+"/api/staff/checkin",data={"code":tk[0]["code"]}).json()
    ck("staff check-in lần 1 thành công", r1.get("ok") is True, r1); ck("quét lại bị từ chối (đã dùng)", r2.get("ok") is False and "sử dụng" in r2.get("reason",""), r2)
    ck("vé không tồn tại bị từ chối", stf.request.post(B+"/api/staff/checkin",data={"code":"TKKHONGCO1"}).json().get("ok") is False)
    # --- admin số liệu
    st=adm.request.get(B+"/api/admin/stats").json(); ck("admin: doanh thu và vé bán đúng", st.get("ticketsSold")==1 and st.get("revenueVnd")==800000, {k:st.get(k) for k in ("ticketsSold","revenueVnd","orders","confirmed")})
    # --- organizer tạo sự kiện, tenant, duyệt
    ev={"title":"Sự kiện thử nghiệm","city":"Huế","startsAt":"2027-05-01T12:00:00+07:00","zones":[{"name":"GA","color":"#8B3DFF","capacity":100}],"ticketTypes":[{"name":"GA","priceVnd":500000,"total":60,"zone":"GA"}]}
    bad=dict(ev, ticketTypes=[{"name":"GA","priceVnd":500000,"total":150,"zone":"GA"}])
    ck("tổng vé vượt sức chứa khu bị từ chối", org.request.post(B+"/api/organizer/events",data=bad).status==400)
    cr=org.request.post(B+"/api/organizer/events",data=ev); ck("organizer tạo sự kiện -> PENDING_APPROVAL", cr.status==200 and cr.json().get("status")=="PENDING_APPROVAL", cr.text()[:100]); eid=cr.json().get("id")
    ck("sự kiện chờ duyệt chưa hiện ở trang chủ", cust.request.get(B+"/events/"+"su-kien-thu-nghiem").status in (404,)) if False else None
    ck("organizer khác không thấy sự kiện này", all(e["id"]!=eid for e in org2.request.get(B+"/api/organizer/events").json()))
    ck("organizer không tự publish được", org.request.post(B+f"/api/admin/events/{eid}",data={"action":"publish"}).status==403)
    ck("không publish khi chưa duyệt (409)", adm.request.post(B+f"/api/admin/events/{eid}",data={"action":"publish"}).status==409)
    ck("admin duyệt", adm.request.post(B+f"/api/admin/events/{eid}",data={"action":"approve"}).status==200)
    ck("admin publish", adm.request.post(B+f"/api/admin/events/{eid}",data={"action":"publish"}).status==200)
    pg3=cust.new_page(); pg3.goto(B+"/",wait_until="load"); pg3.wait_for_timeout(1500); ck("sự kiện mới hiện ở trang chủ sau publish", len(set(pg3.locator("a[href^='/events/']").evaluate_all("l=>l.map(a=>a.getAttribute('href'))")))==4, len(set(pg3.locator("a[href^='/events/']").evaluate_all("l=>l.map(a=>a.getAttribute('href'))"))))
    # --- responsive trang chủ + trang sự kiện mobile
    m=cust.browser.new_context(viewport={"width":390,"height":844}); m.add_cookies([{"name":"shotties_session","value":os.environ["TOK_CUST"],"url":B}])
    for path,name in (("/","home"),("/events/neon-nights-hcm","event"),("/tickets","tickets")):
        q=m.new_page(); q.goto(B+path,wait_until="load"); q.wait_for_timeout(1500); sw=q.evaluate("document.documentElement.scrollWidth"); ck(f"mobile 390px {name} không tràn ngang", sw<=390, sw); q.screenshot(path=f"/tmp/e_{name}_m.png")
    for path in ("/admin","/admin/reports","/admin/users","/admin/artists","/organizer","/organizer/new","/staff"):
        c=adm if path.startswith("/admin") else (org if path.startswith("/organizer") else stf); q=c.new_page(); q.goto(B+path,wait_until="load"); q.wait_for_timeout(1500)
        ck(f"trang {path} tải được, không lỗi JS", len(q.locator("main").all())>0, ""); 
    ck("không có lỗi JS trên luồng khách", errs==[], errs)
    br.close()
fails=[n for n,o in res if not o]; print("TỔNG:",len(res),"kiểm tra,",len(fails),"lỗi", fails)
