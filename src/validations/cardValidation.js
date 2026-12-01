import Joi from 'joi'
import { StatusCodes } from 'http-status-codes'
import ApiError from '~/utils/ApiError'
import { OBJECT_ID_RULE, OBJECT_ID_RULE_MESSAGE } from '~/utils/validators'

const createNew = async (req, res, next) => {
  const correctConditionSchema = Joi.object({
    boardId: Joi.string().required().pattern(OBJECT_ID_RULE).message(OBJECT_ID_RULE_MESSAGE),
    columnId: Joi.string().required().pattern(OBJECT_ID_RULE).message(OBJECT_ID_RULE_MESSAGE),
    title: Joi.string().required().min(3).max(50).trim().strict()
  })

  try {
    await correctConditionSchema.validateAsync(req.body, { abortEarly: false })
    // Nếu dữ liệu hợp lệ, tiếp tục xử lý request sang controller
    next()
  } catch (error) {
    next(new ApiError(StatusCodes.UNPROCESSABLE_ENTITY, new Error(error).message ))
  }
}

// Validate dữ liệu khi cập nhật Card trong ActiveCard Modal
const update = async (req, res, next) => {
  // Kiểm tra định dạng ObjectId của cardId trên URL
  const paramCondition = Joi.object({
    id: Joi.string().required().pattern(OBJECT_ID_RULE).message(OBJECT_ID_RULE_MESSAGE)
  })

  // Các trường text cho phép cập nhật (không dùng .required() vì mỗi lần chỉ sửa 1 phần)
  const bodyCondition = Joi.object({
    title: Joi.string().min(3).max(50).trim().strict(),
    description: Joi.string().allow('').optional()
  })

  try {
    await paramCondition.validateAsync(req.params, { abortEarly: false })
    // allowUnknown: true cho phép các trường động như commentToAdd, incomingMemberInfo đi qua mà không báo lỗi
    await bodyCondition.validateAsync(req.body, {
      abortEarly: false,
      allowUnknown: true
    })
    next()
  } catch (error) {
    next(new ApiError(StatusCodes.UNPROCESSABLE_ENTITY, new Error(error).message))
  }
}

export const cardValidation = {
  createNew,
  update
}