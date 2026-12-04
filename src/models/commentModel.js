import Joi from 'joi'
import { ObjectId } from 'mongodb'
import { GET_DB } from '~/config/mongodb'
import { OBJECT_ID_RULE, OBJECT_ID_RULE_MESSAGE } from '~/utils/validators'
import { userModel } from './userModel'

const COMMENT_COLLECTION_NAME = 'comments'
const COMMENT_COLLECTION_SCHEMA = Joi.object({
  boardId: Joi.string().required().pattern(OBJECT_ID_RULE).message(OBJECT_ID_RULE_MESSAGE),
  cardId: Joi.string().required().pattern(OBJECT_ID_RULE).message(OBJECT_ID_RULE_MESSAGE),
  userId: Joi.string().required().pattern(OBJECT_ID_RULE).message(OBJECT_ID_RULE_MESSAGE),

  content: Joi.string().required().min(1).max(2000).trim().strict(),

  createdAt: Joi.date().timestamp('javascript').default(Date.now),
  updatedAt: Joi.date().timestamp('javascript').default(null),
  _destroy: Joi.boolean().default(false)
})

// const INVALID_UPDATE_FIELDS = ['_id', 'boardId', 'cardId', 'userId', 'createdAt']

const validateBeforeCreate = async (data) => {
  return await COMMENT_COLLECTION_SCHEMA.validateAsync(data, { abortEarly: false })
}

const createNew = async (data) => {
  try {
    const validData = await validateBeforeCreate(data)
    const newCommentToAdd = {
      ...validData,
      boardId: new ObjectId(validData.boardId),
      cardId: new ObjectId(validData.cardId),
      userId: new ObjectId(validData.userId)
    }

    return await GET_DB().collection(COMMENT_COLLECTION_NAME).insertOne(newCommentToAdd)
  } catch (error) {
    throw new Error(error)
  }
}

const findOneById = async (commentId) => {
  try {
    return await GET_DB().collection(COMMENT_COLLECTION_NAME).findOne({
      _id: new ObjectId(commentId),
      _destroy: false
    })
  } catch (error) {
    throw new Error(error)
  }
}

// Lấy toàn bộ danh sách bình luận của một Card + join thông tin user mới nhất
const getCommentsByCardId = async (cardId) => {
  try {
    const queryCondition = {
      cardId: new ObjectId(cardId),
      _destroy: false
    }

    const results = await GET_DB().collection(COMMENT_COLLECTION_NAME).aggregate([
      { $match: queryCondition },
      { $sort: { createdAt: -1, _id: -1 } }, // Bình luận mới nhất hiển thị trên đầu
      {
        $lookup: {
          from: userModel.USER_COLLECTION_NAME,
          localField: 'userId',
          foreignField: '_id',
          as: 'user',
          pipeline: [
            // Chỉ lấy các trường công khai, loại bỏ thông tin nhạy cảm
            { $project: { password: 0, verifyToken: 0 } }
          ]
        }
      },
      {
        // Bung mảng user (1 phần tử) thành object trực tiếp để khớp với response của API POST
        $unwind: {
          path: '$user',
          preserveNullAndEmptyArrays: true // Giữ lại bình luận kể cả khi tài khoản user đã bị xóa
        }
      }
    ]).toArray()

    return results
  } catch (error) {
    throw new Error(error)
  }
}

const update = async (commentId, updateData) => {
  try {
    return await GET_DB().collection(COMMENT_COLLECTION_NAME).findOneAndUpdate(
      { _id: new ObjectId(commentId), _destroy: false },
      { $set: updateData },
      { returnDocument: 'after' }
    )
  } catch (error) {
    throw new Error(error)
  }
}

// Xóa mềm một bình luận
const deleteOneById = async (commentId) => {
  try {
    return await GET_DB().collection(COMMENT_COLLECTION_NAME).findOneAndUpdate(
      { _id: new ObjectId(commentId) },
      { $set: { _destroy: true, updatedAt: Date.now() } },
      { returnDocument: 'after' }
    )
  } catch (error) {
    throw new Error(error)
  }
}

// Xóa toàn bộ bình luận khi xóa Card hoặc Column
const deleteManyByCardId = async (cardId) => {
  try {
    return await GET_DB().collection(COMMENT_COLLECTION_NAME).deleteMany({
      cardId: new ObjectId(cardId)
    })
  } catch (error) {
    throw new Error(error)
  }
}

export const commentModel = {
  COMMENT_COLLECTION_NAME,
  COMMENT_COLLECTION_SCHEMA,
  createNew,
  findOneById,
  getCommentsByCardId,
  update,
  deleteOneById,
  deleteManyByCardId
}