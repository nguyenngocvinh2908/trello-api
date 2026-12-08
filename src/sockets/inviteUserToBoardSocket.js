export const inviteUserToBoardSocket = (socket) => {
  // Lắng nghe sự kiện từ client vừa gửi lời mời thành công
  socket.on('FE_USER_INVITED_TO_BOARD', (invitation) => {
    // Phát ngược lại dữ liệu lời mời cho tất cả client khác (trừ người gửi)
    socket.broadcast.emit('BE_USER_INVITED_TO_BOARD', invitation)
  })
}