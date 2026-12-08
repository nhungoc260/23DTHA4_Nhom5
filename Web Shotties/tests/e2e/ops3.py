"""E2E: báo cáo chi tiết từng sự kiện của Organizer. Chạy sau smoke.py (cần sự kiện 'Sự kiện thử nghiệm' đã publish) và TT_HUE."""
import os
from playwright.sync_api import sync_playwright
B="http://localhost:3100"; res=[]
def ck(n,o,i=""): res.append((n,o)); print(("PASS " if o else "FAIL ")+n+(" | "+str(i)[:150] if i else ""))
with sync_playwright() as p:
    br=p.chromium.launch()
    def ctx(t,w=1440): c=br.new_context(viewport={"width":w,"height":900}); c.add_cookies([{"name":"shotties_session","value":t,"url":B}]); return c
    O_,O2_,C_,A_=[ctx(os.environ["TOK_"+k]) for k in ("ORG","ORG2","CUST","ADMIN")]; O,O2,C,A=[x.request for x in (O_,O2_,C_,A_)]; anon=br.new_context().request
    ev=[e for e in O.get(B+"/api/organizer/events").json() if e["title"]=="Sự kiện thử nghiệm"][0]["id"]
    code=C.post(B+"/api/bookings",data={"acceptTerms":True,"ticketTypeId":os.environ["TT_HUE"],"quantity":1}).json()["code"]; ck("khách mua 1 vé (500.000đ)",C.post(B+"/api/payments/demo",data={"code":code,"outcome":"success"}).json().get("result")=="confirmed")
    s=O.get(B+f"/api/organizer/events/{ev}/stats").json()
    ck("thống kê: bán 1 vé, doanh thu 500.000đ",s["sold"]==1 and s["revenueVnd"]==500000 and s["total"]==60,{k:s[k] for k in ("sold","total","revenueVnd","tickets","checkedIn")})
    ck("thống kê: theo loại vé có tên khu vực",s["byType"][0]["zone"]=="GA" and s["byType"][0]["revenueVnd"]==500000)
    ck("thống kê: doanh thu theo ngày khớp tổng",sum(d["value"] for d in s["days"])==500000,s["days"])
    ck("thống kê: chưa check-in",s["checkedIn"]==0 and s["tickets"]==1)
    ck("Organizer khác xem thống kê sự kiện này -> 404",O2.get(B+f"/api/organizer/events/{ev}/stats").status==404)
    ck("Customer -> 403, chưa đăng nhập -> 401",C.get(B+f"/api/organizer/events/{ev}/stats").status==403 and anon.get(B+f"/api/organizer/events/{ev}/stats").status==401)
    ck("sự kiện không tồn tại -> 404",O.get(B+"/api/organizer/events/3f2b1c9e-0000-4000-8000-000000000000/stats").status==404)
    pg=O_.new_page(); pg.goto(B+"/organizer/reports",wait_until="load"); pg.wait_for_timeout(1500); pg.get_by_role("link",name="Sự kiện thử nghiệm").click(); pg.wait_for_url("**/organizer/reports/"+ev); pg.wait_for_timeout(1800)
    t=pg.inner_text("main"); ck("từ danh sách bấm vào báo cáo sự kiện, hiện doanh thu và loại vé","500.000đ" in t and "GA" in t and "1/60" in t); pg.screenshot(path="/tmp/ev_report.png")
    m=br.new_context(viewport={"width":390,"height":844}); m.add_cookies([{"name":"shotties_session","value":os.environ["TOK_ORG"],"url":B}]); q=m.new_page(); q.goto(B+"/organizer/reports/"+ev,wait_until="load"); q.wait_for_timeout(1800); w=q.evaluate("document.documentElement.scrollWidth"); ck("báo cáo sự kiện mobile 390px không tràn ngang",w<=390,w)
    pg2=O2_.new_page(); pg2.goto(B+"/organizer/reports/"+ev,wait_until="load"); pg2.wait_for_timeout(1500); ck("Organizer khác mở trang báo cáo thấy lỗi, không thấy dữ liệu","500.000đ" not in pg2.inner_text("body"))
    br.close()
print("TỔNG:",len(res),"kiểm tra,",len([1 for n,o in res if not o]),"lỗi",[n for n,o in res if not o])
