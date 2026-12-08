import { StatusCodes } from 'http-status-codes'
import ApiError from '~/utils/ApiError'
import { userModel } from '~/models/userModel'
import { boardModel } from '~/models/boardModel'
import { invitationModel } from '~/models/invitationModel'
import { INVITATION_TYPES, BOARD_INVITATION_STATUS } from '~/utils/constants'
import { pickUser } from '~/utils/formatters'

// Các trường không cho phép cập nhật sau khi tạo
const INVALID_UPDATE_FIELDS = ['_id', 'inviterId', 'inviteeId', 'type', 'createdAt']

const createNewBoardInvitation = async (reqBody, inviterId) => {
  try {
    // 1. Truy vấn đồng thời người mời, người được mời và Board từ database
    const [inviter, invitee, board] = await Promise.all([
      userModel.findOneById(inviterId),
      userModel.findOneByEmail(reqBody.inviteeEmail),
      boardModel.findOneById(reqBody.boardId)
    ])

    // 2. Kiểm tra tồn tại của cả 3 thực thể
    if (!inviter || !invitee || !board) throw new ApiError(StatusCodes.NOT_FOUND, 'Inviter, Invitee or Board not found!')

    // 3. Chặn tự mời chính mình
    if (inviter._id.equals(invitee._id)) throw new ApiError(StatusCodes.UNPROCESSABLE_ENTITY, 'You cannot invite yourself to the board!')

    // 4. Kiểm tra người được mời đã là thành viên hoặc chủ sở hữu Board chưa
    const boardMemberIds = [...(board.ownerIds || []), ...(board.memberIds || [])].map((id) => id.toString())
    if (boardMemberIds.includes(invitee._id.toString())) throw new ApiError(StatusCodes.CONFLICT, 'User is already a member of this board!')

    // 5. Kiểm tra lời mời phải từ owner (người sở hữu boad)
    const boardOwnerIds = (board.ownerIds || []).map((id) => id.toString())
    if (!boardOwnerIds.includes(inviterId)) throw new ApiError(StatusCodes.FORBIDDEN, 'Only board owners can invite new members!')

    // 6. Chuẩn bị dữ liệu và lưu lời mời mới vào collection invitations
    const newInvitationData = {
      inviterId,
      inviteeId: invitee._id.toString(),
      type: INVITATION_TYPES.BOARD_INVITATION,
      boardInvitation: {
        boardId: board._id.toString(),
        status: BOARD_INVITATION_STATUS.PENDING
      }
    }

    const createdInvitation = await invitationModel.createNewBoardInvitation(newInvitationData)
    const getInvitation = await invitationModel.findOneById(createdInvitation.insertedId)

    // 6. Trả về đầy đủ thông tin lời mời kèm board, inviter và invitee (đã lọc bỏ trường nhạy cảm)
    return {
      ...getInvitation,
      board,
      inviter: pickUser(inviter),
      invitee: pickUser(invitee)
    }
  } catch (error) {
    throw error
  }
}

// Lấy danh sách thông báo của user đang đăng nhập
const getInvitations = async (userId) => {
  try {
    return await invitationModel.findByUser(userId)
  } catch (error) {
    throw error
  }
}

// Cập nhật trạng thái lời mời (ACCEPTED hoặc REJECTED)
const updateBoardInvitation = async (userId, invitationId, status) => {
  try {
    const getInvitation = await invitationModel.findOneById(invitationId)
    if (!getInvitation) throw new ApiError(StatusCodes.NOT_FOUND, 'Invitation not found!')

    // Đảm bảo chỉ người được mời mới có quyền phản hồi lời mời này
    if (getInvitation.inviteeId.toString() !== userId) throw new ApiError(StatusCodes.FORBIDDEN, 'You are not authorized to update this invitation!')

    const boardId = getInvitation.boardInvitation.boardId.toString()
    const getBoard = await boardModel.findOneById(boardId)
    if (!getBoard) throw new ApiError(StatusCodes.NOT_FOUND, 'Board not found!')

    // Kiểm tra xem user đã là thành viên hoặc chủ sở hữu của Board chưa
    const boardOwnerAndMemberIds = [...(getBoard.ownerIds || []), ...(getBoard.memberIds || [])].map((id) => id.toString())

    if (status === BOARD_INVITATION_STATUS.ACCEPTED && boardOwnerAndMemberIds.includes(userId)) throw new ApiError(StatusCodes.NOT_ACCEPTABLE, 'You are already a member of this board!')

    const updateData = {
      boardInvitation: {
        ...getInvitation.boardInvitation,
        status
      },
      isRead: true,
      updatedAt: Date.now()
    }

    Object.keys(updateData).forEach((fieldName) => {
      if (INVALID_UPDATE_FIELDS.includes(fieldName)) {
        delete updateData[fieldName]
      }
    })

    // Bước 1: Cập nhật trạng thái lời mời trong collection invitations
    const updatedInvitation = await invitationModel.update(invitationId, updateData)

    // Bước 2: Nếu người dùng bấm Accept thì thêm userId vào memberIds của Board
    if (updatedInvitation.boardInvitation.status === BOARD_INVITATION_STATUS.ACCEPTED) await boardModel.pushMemberIds(boardId, userId)

    return updatedInvitation
  } catch (error) {
    throw error
  }
}

// Đánh dấu toàn bộ thông báo của user là đã xem
const markAllAsRead = async (userId) => {
  try {
    await invitationModel.markAllAsReadByUser(userId)
    return { acknowledged: true }
  } catch (error) {
    throw error
  }
}

export const invitationService = {
  createNewBoardInvitation,
  getInvitations,
  updateBoardInvitation,
  markAllAsRead
}