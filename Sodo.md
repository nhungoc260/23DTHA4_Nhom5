# Sơ đồ hệ thống bán vé sự kiện (Shotties)

## 1. ERD
```mermaid
erDiagram
    USER ||--o| USER_AVATAR : "có"
    USER ||--o| ORGANIZER_APPLICATION : "nộp đơn"
    USER ||--o{ EVENT : "tổ chức"
    USER ||--o{ VENUE : "tạo"
    USER ||--o{ BOOKING : "đặt"
    USER ||--o{ NOTIFICATION : "nhận"
    USER ||--o{ FAVORITE : "yêu thích"
    USER ||--o{ WAITING_ENTRY : "xếp hàng chờ"
    USER ||--o{ STAFF_ASSIGNMENT : "được phân công"
    USER ||--o{ CHECKIN : "quét vé (staff)"
    USER ||--o{ PASSWORD_RESET : "đặt lại MK"

    GENRE ||--o{ EVENT : "phân loại"
    VENUE ||--o{ EVENT : "diễn ra tại"
    EVENT ||--o{ EVENT_ZONE : "chia khu"
    EVENT ||--o{ TICKET_TYPE : "có loại vé"
    EVENT ||--o{ TICKET : "phát hành"
    EVENT ||--o{ FAVORITE : "được thích"
    EVENT ||--o{ WAITING_ENTRY : "hàng chờ"
    EVENT ||--o{ STAFF_ASSIGNMENT : "phân công"
    EVENT ||--o{ EVENT_ARTIST : "biểu diễn"
    ARTIST ||--o{ EVENT_ARTIST : "tham gia"

    EVENT_ZONE ||--o{ TICKET_TYPE : "áp dụng"
    TICKET_TYPE ||--o{ BOOKING : "được đặt"
    TICKET_TYPE ||--o{ SEAT : "có ghế"
    BOOKING ||--|| PAYMENT : "thanh toán"
    BOOKING ||--o{ TICKET : "sinh vé"
    BOOKING ||--o{ SEAT : "giữ ghế"
    TICKET ||--o{ CHECKIN : "được quét"

    USER {
        string id PK
        string email UK
        string name
        enum role "ADMIN|ORGANIZER|STAFF|CUSTOMER"
        boolean locked
        string passwordHash
        string facebookId UK
        datetime createdAt
    }
    USER_AVATAR {
        string userId PK,FK
        string data
        datetime updatedAt
    }
    ORGANIZER_APPLICATION {
        string id PK
        string userId FK,UK
        string orgName
        string representative
        string phone
        string taxCode
        enum status
    }
    VENUE {
        string id PK
        string name
        string address
        string city
        int capacity
        enum status
        string createdById FK
    }
    GENRE {
        string id PK
        string name UK
    }
    EVENT {
        string id PK
        string slug UK
        string title
        string city
        datetime startsAt
        datetime saleStartsAt
        datetime saleEndsAt
        enum status
        boolean queueEnabled
        string organizerId FK
        string venueId FK
        string genreId FK
    }
    EVENT_ZONE {
        string id PK
        string eventId FK
        string name
        string color
        int capacity
    }
    ARTIST {
        string id PK
        string slug UK
        string name
        string genre
    }
    EVENT_ARTIST {
        string eventId PK,FK
        string artistId PK,FK
    }
    TICKET_TYPE {
        string id PK
        string eventId FK
        string zoneId FK
        string name
        int priceVnd
        int total
        int sold
        int held
        int maxPerUser
    }
    SEAT {
        string id PK
        string ticketTypeId FK
        string bookingId FK
        int row
        int number
        string label
    }
    BOOKING {
        string id PK
        string code UK
        string userId FK
        string ticketTypeId FK
        int quantity
        int totalVnd
        enum status
        datetime expiresAt
    }
    PAYMENT {
        string id PK
        string bookingId FK,UK
        int amountVnd
        enum status
        string providerTxId UK
        string note
    }
    TICKET {
        string id PK
        string code UK
        string qrToken UK
        string bookingId FK
        string eventId FK
        enum status
        datetime checkedInAt
        string seatLabel
    }
    CHECKIN {
        string id PK
        string ticketId FK
        string staffId FK
        string scannedCode
        string result
        datetime at
    }
    STAFF_ASSIGNMENT {
        string id PK
        string eventId FK
        string userId FK
    }
    FAVORITE {
        string userId PK,FK
        string eventId PK,FK
    }
    WAITING_ENTRY {
        string id PK
        string eventId FK
        string userId FK
        datetime joinedAt
        datetime admittedAt
    }
    NOTIFICATION {
        string id PK
        string userId FK
        string title
        string body
        datetime readAt
    }
    PASSWORD_RESET {
        string id PK
        string userId FK
        string tokenHash UK
        datetime expiresAt
    }
```

## 2. Class diagram 2 lớp (Service - Entity)

Lớp xử lý nghiệp vụ gồm các lớp có stereotype Service, lớp dữ liệu gồm các lớp có stereotype Entity.

```mermaid
classDiagram
    direction LR
    class BookingService {
        <<Service>>
        +createBooking(userId, ticketTypeId, qty, seats)
        +expireOverdue()
        +cancelBooking(code, userId)
    }
    class PaymentService {
        <<Service>>
        +confirmPayment(code, txId, amountVnd)
        +settle(code, amountVnd, success, txId)
    }
    class TicketService {
        <<Service>>
        +issueTickets(bookingId, eventId, qty, seats)
    }
    class SeatService {
        <<Service>>
        +claimSeats(ticketTypeId, seats, bookingId)
    }
    class CheckInService {
        <<Service>>
        +checkInTicket(key, staff)
    }
    class QueueService {
        <<Service>>
        +hasPass(eventId, userId)
    }
    class EventService {
        <<Service>>
        +create(data)
        +submitForApproval(id)
        +approve(id)
        +reject(id, reason)
    }
    class AuthService {
        <<Service>>
        +register(email, name, password)
        +login(email, password)
        +requireRole(roles)
    }
    class NotificationService {
        <<Service>>
        +notify(userId, title, body)
        +emailBookingConfirmed(code)
    }
    class User {
        <<Entity>>
        id, email, name, role, locked
    }
    class Event {
        <<Entity>>
        id, slug, title, startsAt, status, queueEnabled
    }
    class Venue {
        <<Entity>>
        id, name, address, capacity
    }
    class TicketType {
        <<Entity>>
        id, name, priceVnd, total, sold, held, maxPerUser
    }
    class Booking {
        <<Entity>>
        id, code, quantity, totalVnd, status, expiresAt
    }
    class Payment {
        <<Entity>>
        id, amountVnd, status, providerTxId
    }
    class Ticket {
        <<Entity>>
        id, code, qrToken, status, seatLabel
    }
    class Seat {
        <<Entity>>
        id, row, number, label
    }
    class CheckIn {
        <<Entity>>
        id, scannedCode, result, at
    }
    class StaffAssignment {
        <<Entity>>
    }
    class WaitingEntry {
        <<Entity>>
        id, joinedAt, admittedAt
    }
    class Notification {
        <<Entity>>
        id, title, body, readAt
    }

    BookingService ..> SeatService
    BookingService ..> QueueService
    PaymentService ..> TicketService
    PaymentService ..> NotificationService
    BookingService ..> Booking
    PaymentService ..> Payment
    TicketService ..> Ticket
    SeatService ..> Seat
    CheckInService ..> CheckIn
    QueueService ..> WaitingEntry
    EventService ..> Event
    AuthService ..> User
    NotificationService ..> Notification

    User "1" --> "0..*" Booking : đặt
    User "1" --> "0..*" Event : tổ chức
    User "1" --> "0..*" CheckIn : quét
    User "1" --> "0..*" Notification
    Event "1" --> "1..*" TicketType
    Event "0..*" --> "0..1" Venue
    Event "1" --> "0..*" Ticket
    Event "1" --> "0..*" StaffAssignment
    Event "1" --> "0..*" WaitingEntry
    TicketType "1" --> "0..*" Booking
    TicketType "1" --> "0..*" Seat
    Booking "1" --> "1" Payment
    Booking "1" --> "1..*" Ticket
    Booking "1" --> "0..*" Seat
    Ticket "1" --> "0..*" CheckIn
```

## 3. Sequence diagram: Đặt vé và thanh toán
```mermaid
sequenceDiagram
    autonumber
    actor KH as Khách hàng
    participant UI as Giao diện (Trang sự kiện / Thanh toán)
    participant API as API /bookings
    participant BS as BookingService
    participant PS as PaymentService
    participant GW as Cổng thanh toán / Ngân hàng
    participant DB as CSDL (PostgreSQL)

    KH->>UI: Chọn loại vé, số lượng (hoặc ghế), đồng ý điều khoản
    UI->>API: POST /api/bookings
    API->>API: requireRole(), kiểm tra dữ liệu (zod)
    API->>BS: createBooking(userId, ticketTypeId, qty, seats)
    BS->>DB: expireOverdue() - trả vé các đơn hết hạn
    BS->>DB: BEGIN, khóa theo userId
    BS->>DB: Kiểm tra sự kiện PUBLISHED, thời gian bán, hàng chờ, giới hạn vé/người
    BS->>DB: UPDATE TicketType SET held += qty (nếu còn đủ vé)
    alt Không đủ vé hoặc không hợp lệ
        DB-->>BS: 0 dòng được cập nhật
        BS-->>API: AppError
        API-->>UI: 400 + thông báo lỗi
    else Hợp lệ
        BS->>DB: INSERT Booking (PENDING, expiresAt) + Payment (PENDING)
        BS->>DB: claimSeats() nếu chọn ghế
        BS->>DB: COMMIT
        BS-->>API: Booking(code)
        API-->>UI: 200 {code}
        UI->>KH: Chuyển sang trang /pay/{code}, hiện mã QR + đồng hồ giữ vé
    end

    KH->>GW: Thanh toán (VietQR / VNPay / MoMo / ZaloPay / OnePay / Demo)
    GW->>PS: Webhook / IPN (đã xác thực chữ ký)
    PS->>DB: BEGIN, khóa dòng Booking (FOR UPDATE)
    alt Đúng số tiền, còn hạn, sự kiện chưa hủy
        PS->>DB: Payment = SUCCESS, Booking = CONFIRMED
        PS->>DB: TicketType: sold += qty, held -= qty
        PS->>DB: Tạo Ticket (code + qrToken) cho từng vé
        PS->>DB: Tạo Notification cho khách
        PS->>DB: COMMIT
        PS-->>GW: confirmed
        PS->>KH: Gửi email xác nhận, vé trong mục "Vé của tôi"
    else Sai tiền / quá hạn / sự kiện đã hủy
        PS->>DB: Payment = NEEDS_REVIEW, ghi AuditLog
        PS-->>GW: needs_review (Admin đối soát, hoàn tiền)
    end
```

## 4. Sequence diagram: Check-in vé
```mermaid
sequenceDiagram
    autonumber
    actor NV as Nhân viên soát vé (Staff)
    participant UI as Ứng dụng quét (Staff PWA)
    participant API as API /staff/checkin
    participant CS as CheckInService
    participant DB as CSDL (PostgreSQL)

    NV->>UI: Quét QR trên vé của khách
    UI->>API: POST /api/staff/checkin {code}
    API->>API: requireRole(STAFF, ADMIN)
    API->>CS: checkInTicket(code, staff)
    CS->>DB: Tìm Ticket theo qrToken hoặc code
    alt Không tìm thấy vé
        CS->>DB: Ghi CheckIn (NOT_FOUND)
        CS-->>UI: ok=false, "Vé không tồn tại"
    else Tìm thấy vé
        opt Người quét là STAFF
            CS->>DB: Kiểm tra StaffAssignment (eventId, staffId)
        end
        alt Staff không được phân công sự kiện này
            CS->>DB: Ghi CheckIn (WRONG_EVENT)
            CS-->>UI: ok=false, "Vé không thuộc sự kiện bạn phụ trách"
        else Vé đã hủy / hoàn tiền / vô hiệu
            CS->>DB: Ghi CheckIn (CANCELLED / REFUNDED / INVALID)
            CS-->>UI: ok=false, "Vé đã bị hủy hoặc hoàn tiền"
        else Hợp lệ
            CS->>DB: UPDATE Ticket SET status=CHECKED_IN WHERE status=VALID
            alt 0 dòng được cập nhật (đã có thiết bị khác quét trước)
                CS->>DB: Ghi CheckIn (ALREADY_USED)
                CS-->>UI: ok=false, "Vé đã được sử dụng"
            else Cập nhật thành công
                CS->>DB: Ghi CheckIn (OK)
                CS-->>UI: ok=true, tên sự kiện, mã vé, ghế
            end
        end
    end
    UI-->>NV: Hiện kết quả xanh / đỏ
```
