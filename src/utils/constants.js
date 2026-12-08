import { env } from '~/config/environment'

export const WHITELIST_DOMAINS = [
  'http://localhost:5173'
  // ...vv ví dụ mai sau deploy lên domain chính thức thì thêm domain vào đây
]

export const BOARD_TYPES = {
  PUBLIC: 'PUBLIC',
  PRIVATE: 'PRIVATE'
}

export const WEBSITE_DOMAIN = (env.BUILD_MODE === 'production')
  ? env.WEBSITE_DOMAIN_PRODUCTION
  : env.WEBSITE_DOMAIN_DEVELOPMENT

export const DEFAULT_PAGE = 1
export const DEFAULT_ITEMS_PER_PAGE = 8

export const INVITATION_TYPES = {
  BOARD_INVITATION: 'BOARD_INVITATION'
}

export const BOARD_INVITATION_STATUS = {
  PENDING: 'PENDING',
  ACCEPTED: 'ACCEPTED',
  REJECTED: 'REJECTED'
}

export const CARD_MEMBER_ACTIONS = {
  ADD: 'ADD',
  REMOVE: 'REMOVE'
}