import { StatusCodes } from 'http-status-codes'
import ApiError from '~/utils/ApiError'
import { userModel } from '~/models/userModel'
import { boardModel } from '~/models/boardModel'
import { invitationModel } from '~/models/invitationModel'
import { INVITATION_TYPES, BOARD_INVITATION_STATUS } from '~/utils/constants'
import { pickUser } from '~/utils/formatters'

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

    // 5. Chuẩn bị dữ liệu và lưu lời mời mới vào collection invitations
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

export const invitationService = {
  createNewBoardInvitation
}