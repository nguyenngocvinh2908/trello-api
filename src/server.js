/* eslint-disable no-console */
import express from 'express'
import exitHook from 'async-exit-hook'
import cors from 'cors'
import { corsOptions } from '~/config/cors'
import { env } from '~/config/environment'
import { CONNECT_DB, CLOSE_DB } from '~/config/mongodb'
import { APIs_V1 } from '~/routes/v1'
import { errorHandlingMiddleware } from '~/middlewares/errorHandlingMiddleware'
import cookieParser from 'cookie-parser'
// Xử lý socket.io
import http from 'http'
import { Server } from 'socket.io'
import { inviteUserToBoardSocket } from '~/sockets/inviteUserToBoardSocket'

const START_SERVER = () => {
  const app = express()

  app.use(cors(corsOptions))

  // Fix cái vụ Cache from disk of ExpressJS
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  // Cấu hình cookie Paser
  app.use(cookieParser())

  // Enable JSON parsing for incoming requests
  app.use(express.json())

  // Use APIs V1
  app.use('/v1/', APIs_V1)

  // Middleware xử lý lỗi tập trung
  app.use(errorHandlingMiddleware)

  // Tạo server HTTP bọc Express app để dùng chung cổng với Socket.io
  const server = http.createServer(app)

  // Khởi tạo Socket.io với cấu hình CORS đồng bộ với Express
  const io = new Server(server, { cors: corsOptions })

  io.on('connection', (socket) => {
    // Kích hoạt các sự kiện liên quan đến mời thành viên vào Board
    inviteUserToBoardSocket(socket)
  })

  // Fix: Dùng server.listen thay cho app.listen ở cả Production và Local Dev
  if (env.BUILD_MODE === 'production') {
    server.listen(process.env.PORT, () => {
      console.log(`Production: Back-end Server is running successfully at Port: ${process.env.PORT}`)
    })
  } else {
    server.listen(env.LOCAL_DEV_APP_PORT, env.LOCAL_DEV_APP_HOST, () => {
      console.log(`Local DEV: Back-end Server is running successfully at Host: ${env.LOCAL_DEV_APP_HOST} and Port: ${env.LOCAL_DEV_APP_PORT}`)
    })
  }

  // Khi nhận được tín hiệu thoát (exit signal) từ hệ thống, sẽ gọi hàm async-exit-hook để thực hiện các công việc dọn dẹp trước khi thoát khỏi ứng dụng.
  exitHook(() => {
    try {
      console.log('4. Closing Server connection...')
      CLOSE_DB()
      console.log('5. Server connection closed successfully!')
    } catch (error) {
      console.error('Error closing MongoDB connection:', error)
    }
  })
}

// Chỉ kết nối tới Database MongoDB thành công thì mới Start Server lên
(async () => {
  try {
    console.log('1. Connecting to MongoDB...')
    await CONNECT_DB()
    console.log('2. Connected to MongoDB Cloud Atlas!')
    START_SERVER()
  } catch (error) {
    console.error('Error connecting to MongoDB:', error)
    process.exit(0) // Exit the process with an error code
  }
})()
