generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role {
  EMPLOYEE
  MANAGER
}

enum RequestType {
  OVERTIME
  LEAVE
}

enum RequestStatus {
  PENDING
  APPROVED
  REJECTED
}

model User {
  id           String   @id @default(cuid())
  email        String   @unique
  passwordHash String
  name         String
  department   String
  role         Role     @default(EMPLOYEE)
  active       Boolean  @default(true)
  createdAt    DateTime @default(now())

  managerId String?
  manager   User?   @relation("ManagerToEmployees", fields: [managerId], references: [id])
  employees User[]  @relation("ManagerToEmployees")

  attendances     Attendance[]
  submittedByMe   LeaveRequest[] @relation("EmployeeRequests")
  decidedByMe     LeaveRequest[] @relation("ApproverRequests")
}

model Attendance {
  id        String    @id @default(cuid())
  userId    String
  user      User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  date      DateTime  @db.Date
  clockIn   DateTime?
  clockOut  DateTime?
  createdAt DateTime  @default(now())
  updatedAt DateTime  @updatedAt

  @@unique([userId, date])
  @@index([date])
}

model LeaveRequest {
  id      String @id @default(cuid())

  employeeId String
  employee   User   @relation("EmployeeRequests", fields: [employeeId], references: [id], onDelete: Cascade)

  type   RequestType
  date   DateTime    @db.Date
  amount Float
  reason String

  status          RequestStatus @default(PENDING)
  approverId      String?
  approver        User?         @relation("ApproverRequests", fields: [approverId], references: [id])
  approverComment String?

  createdAt DateTime  @default(now())
  decidedAt DateTime?

  @@index([employeeId])
  @@index([status])
  @@index([date])
}
