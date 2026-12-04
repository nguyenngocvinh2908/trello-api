import { StatusCodes } from 'http-status-codes'
import { commentService } from '~/services/commentService'

const createNew = async (req, res, next) => {
  try {
    const createdComment = await commentService.createNew(req.body, req.jwtDecoded)
    res.status(StatusCodes.CREATED).json(createdComment)
  } catch (error) {
    next(error)
  }
}

const getComments = async (req, res, next) => {
  try {
    const { cardId } = req.query
    const result = await commentService.getComments(cardId)
    res.status(StatusCodes.OK).json(result)
  } catch (error) {
    next(error)
  }
}

const update = async (req, res, next) => {
  try {
    const updatedComment = await commentService.update(req.params.id, req.body, req.jwtDecoded)
    res.status(StatusCodes.OK).json(updatedComment)
  } catch (error) {
    next(error)
  }
}

const deleteItem = async (req, res, next) => {
  try {
    const result = await commentService.deleteItem(req.params.id, req.jwtDecoded)
    res.status(StatusCodes.OK).json(result)
  } catch (error) {
    next(error)
  }
}

export const commentController = {
  createNew,
  getComments,
  update,
  deleteItem
}