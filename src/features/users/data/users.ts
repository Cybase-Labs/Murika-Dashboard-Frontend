import { EUserRole, UserDTO } from '@/api/types/auth'
import { EStatus } from '@/api/types/common'
import { faker } from '@faker-js/faker'

// Set a fixed seed for consistent data generation
faker.seed(67890)

export const users: UserDTO[] = Array.from({ length: 500 }, () => {
  const firstName = faker.person.firstName()
  const lastName = faker.person.lastName()
  return {
    id: faker.string.uuid(),
    firstName,
    lastName,
    email: faker.internet.email({ firstName }).toLocaleLowerCase(),
    phone: faker.phone.number({ style: 'international' }),
    status: faker.helpers.arrayElement([EStatus.ACTIVE, EStatus.INACTIVE, EStatus.DELETED]),
    role: faker.helpers.arrayElement([EUserRole.ADMIN, EUserRole.MODERATOR, EUserRole.USER]),
    emailVerified: faker.datatype.boolean(),
    phoneVerified: faker.datatype.boolean(),
    createdAt: faker.string.uuid(),
    updatedAt: faker.string.uuid(),
  }
})
