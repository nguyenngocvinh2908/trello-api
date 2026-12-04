import { StatusCodes } from 'http-status-codes'
import ApiError from '~/utils/ApiError'
import { commentModel } from '~/models/commentModel'
import { cardModel } from '~/models/cardModel'
import { userModel } from '~/models/userModel'

const INVALID_UPDATE_FIELDS = ['_id', 'boardId', 'cardId', 'userId', 'createdAt']

const createNew = async (reqBody, userInfo) => {
  try {
    const newCommentData = {
      ...reqBody,
      userId: userInfo._id
    }

    const createdResult = await commentModel.createNew(newCommentData)
    const getNewComment = await commentModel.findOneById(createdResult.insertedId)

    if (getNewComment) {
      // 1. Tăng biến đếm commentCount trong collection cards lên 1
      await cardModel.updateCommentCount(reqBody.cardId, 1)

      // 2. Gắn thêm thông tin user để Frontend render ngay lập tức mà không cần gọi lại API GET
      const author = await userModel.findOneById(userInfo._id)
      getNewComment.userInfo = {
        _id: author._id,
        email: author.email,
        displayName: author.displayName,
        avatar: author.avatar
      }
    }

    return getNewComment
  } catch (error) {
    throw error
  }
}

const getComments = async (cardId) => {
  try {
    return await commentModel.getCommentsByCardId(cardId)
  } catch (error) {
    throw error
  }
}

const update = async (commentId, reqBody, userInfo) => {
  try {
    const targetComment = await commentModel.findOneById(commentId)
    if (!targetComment) {
      throw new ApiError(StatusCodes.NOT_FOUND, 'Comment not found!')
    }

    // Kiểm tra quyền chính chủ: chỉ người tạo mới được chỉnh sửa nội dung bình luận
    if (targetComment.userId.toString() !== userInfo._id) {
      throw new ApiError(StatusCodes.FORBIDDEN, 'You do not have permission to edit this comment!')
    }

    const updateData = { ...reqBody }
    Object.keys(updateData).forEach((fieldName) => {
      if (INVALID_UPDATE_FIELDS.includes(fieldName)) {
        delete updateData[fieldName]
      }
    })

    return await commentModel.update(commentId, updateData)
  } catch (error) {
    throw error
  }
}

const deleteItem = async (commentId, userInfo) => {
  try {
    const targetComment = await commentModel.findOneById(commentId)
    if (!targetComment) {
      throw new ApiError(StatusCodes.NOT_FOUND, 'Comment not found!')
    }

    if (targetComment.userId.toString() !== userInfo._id) {
      throw new ApiError(StatusCodes.FORBIDDEN, 'You do not have permission to delete this comment!')
    }

    await commentModel.deleteOneById(commentId)
    // Giảm biến đếm commentCount trong collection cards đi 1
    await cardModel.updateCommentCount(targetComment.cardId.toString(), -1)

    return { deleteResult: 'Comment deleted successfully!' }
  } catch (error) {
    throw error
  }
}

export const commentService = {
  createNew,
  getComments,
  update,
  deleteItem
}