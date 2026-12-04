// src/routes/v1/commentRoutes.js
import express from 'express'
import { authMiddleware } from '~/middlewares/authMiddleware'
import { commentValidation } from '~/validations/commentValidation'
import { commentController } from '~/controllers/commentController'

const Router = express.Router()

Router.route('/')
  .get(authMiddleware.isAuthorized, commentValidation.getComments, commentController.getComments)
  .post(authMiddleware.isAuthorized, commentValidation.createNew, commentController.createNew)

Router.route('/:id')
  .patch(authMiddleware.isAuthorized, commentValidation.update, commentController.update)
  .delete(authMiddleware.isAuthorized, commentValidation.deleteItem, commentController.deleteItem)

export const commentRoutes = Router