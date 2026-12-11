import { hasValidAccess } from '../../utils/access'

export default defineEventHandler(async (event) => ({
  granted: await hasValidAccess(event)
}))
