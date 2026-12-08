import Joi from 'joi'
import { ObjectId } from 'mongodb'
import { GET_DB } from '~/config/mongodb'
import { userModel } from '~/models/userModel'
import { boardModel } from '~/models/boardModel'
import { OBJECT_ID_RULE, OBJECT_ID_RULE_MESSAGE } from '~/utils/validators'
import { INVITATION_TYPES, BOARD_INVITATION_STATUS } from '~/utils/constants'

const INVITATION_COLLECTION_NAME = 'invitations'
const INVITATION_COLLECTION_SCHEMA = Joi.object({
  inviterId: Joi.string().required().pattern(OBJECT_ID_RULE).message(OBJECT_ID_RULE_MESSAGE),
  inviteeId: Joi.string().required().pattern(OBJECT_ID_RULE).message(OBJECT_ID_RULE_MESSAGE),
  type: Joi.string().required().valid(...Object.values(INVITATION_TYPES)),

  // Dữ liệu chi tiết khi lời mời thuộc loại mời vào Board
  boardInvitation: Joi.object({
    boardId: Joi.string().required().pattern(OBJECT_ID_RULE).message(OBJECT_ID_RULE_MESSAGE),
    status: Joi.string().required().valid(...Object.values(BOARD_INVITATION_STATUS)).default(BOARD_INVITATION_STATUS.PENDING)
  }).optional(),

  // Trạng thái đã bấm chuông xem thông báo hay chưa
  isRead: Joi.boolean().default(false),

  createdAt: Joi.date().timestamp('javascript').default(Date.now),
  updatedAt: Joi.date().timestamp('javascript').default(null),
  _destroy: Joi.boolean().default(false)
})

const validateBeforeCreate = async (data) => {
  return await INVITATION_COLLECTION_SCHEMA.validateAsync(data, { abortEarly: false })
}

// Tạo mới bản ghi lời mời vào Board
const createNewBoardInvitation = async (data) => {
  try {
    const validData = await validateBeforeCreate(data)

    // Chuyển đổi các ID từ string sang ObjectId trước khi lưu vào MongoDB
    const newInvitationToAdd = {
      ...validData,
      inviterId: new ObjectId(validData.inviterId),
      inviteeId: new ObjectId(validData.inviteeId)
    }

    if (validData.boardInvitation) {
      newInvitationToAdd.boardInvitation = {
        ...validData.boardInvitation,
        boardId: new ObjectId(validData.boardInvitation.boardId)
      }
    }

    return await GET_DB().collection(INVITATION_COLLECTION_NAME).insertOne(newInvitationToAdd)
  } catch (error) {
    throw new Error(error)
  }
}

const findOneById = async (invitationId) => {
  try {
    return await GET_DB().collection(INVITATION_COLLECTION_NAME).findOne({
      _id: new ObjectId(invitationId)
    })
  } catch (error) {
    throw new Error(error)
  }
}

// Lấy toàn bộ lời mời của một user kèm thông tin inviter, invitee và board
const findByUser = async (userId) => {
  try {
    const queryCondition = [
      { inviteeId: new ObjectId(userId) },
      { _destroy: false }
    ]

    const results = await GET_DB().collection(INVITATION_COLLECTION_NAME).aggregate([
      { $match: { $and: queryCondition } },
      { $sort: { createdAt: -1 } }, // Lời mời mới nhất lên đầu
      {
        $lookup: {
          from: userModel.USER_COLLECTION_NAME,
          localField: 'inviterId',
          foreignField: '_id',
          as: 'inviter',
          pipeline: [{ $project: { password: 0, verifyToken: 0 } }]
        }
      },
      {
        $lookup: {
          from: userModel.USER_COLLECTION_NAME,
          localField: 'inviteeId',
          foreignField: '_id',
          as: 'invitee',
          pipeline: [{ $project: { password: 0, verifyToken: 0 } }]
        }
      },
      {
        $lookup: {
          from: boardModel.BOARD_COLLECTION_NAME,
          localField: 'boardInvitation.boardId',
          foreignField: '_id',
          as: 'board'
        }
      },
      // Bung mảng 1 phần tử thành object trực tiếp
      { $unwind: { path: '$inviter', preserveNullAndEmptyArrays: true } },
      { $unwind: { path: '$invitee', preserveNullAndEmptyArrays: true } },
      { $unwind: { path: '$board', preserveNullAndEmptyArrays: true } }
    ]).toArray()

    return results
  } catch (error) {
    throw new Error(error)
  }
}

// Cập nhật trạng thái lời mời
const update = async (invitationId, updateData) => {
  try {

    if (updateData.boardInvitation) {
      updateData.boardInvitation = {
        ...updateData.boardInvitation,
        boardId: new ObjectId(updateData.boardInvitation.boardId)
      }
    }

    return await GET_DB().collection(INVITATION_COLLECTION_NAME).findOneAndUpdate(
      { _id: new ObjectId(invitationId) },
      { $set: updateData },
      { returnDocument: 'after' }
    )
  } catch (error) {
    throw new Error(error)
  }
}

// Đánh dấu toàn bộ thông báo chưa đọc của một user thành đã đọc
const markAllAsReadByUser = async (userId) => {
  try {
    return await GET_DB().collection(INVITATION_COLLECTION_NAME).updateMany(
      { inviteeId: new ObjectId(userId), isRead: false, _destroy: false },
      { $set: { isRead: true, updatedAt: Date.now() } }
    )
  } catch (error) {
    throw new Error(error)
  }
}

export const invitationModel = {
  INVITATION_COLLECTION_NAME,
  INVITATION_COLLECTION_SCHEMA,
  createNewBoardInvitation,
  findOneById,
  findByUser,
  update,
  markAllAsReadByUser
}