import express from 'express'
import { invitationValidation } from '~/validations/invitationValidation'
import { invitationController } from '~/controllers/invitationController'
import { authMiddleware } from '~/middlewares/authMiddleware'

const Router = express.Router()

// Gọi API lấy danh sách lời mời của user hiện tại
Router.route('/')
  .get(authMiddleware.isAuthorized, invitationController.getInvitations)

Router.route('/board')
  .post(authMiddleware.isAuthorized, invitationValidation.createNewBoardInvitation, invitationController.createNewBoardInvitation)

Router.route('/board/:invitationId')
  .patch(authMiddleware.isAuthorized, invitationValidation.updateBoardInvitation, invitationController.updateBoardInvitation)

Router.route('/mark-as-read')
  .patch(authMiddleware.isAuthorized, invitationController.markAllAsRead)

export const invitationRoutes = Router