const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

function randomDate(start, end) {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()))
}

function randomPhone() {
  let num = '9'
  for (let i = 0; i < 9; i++) {
    num += Math.floor(Math.random() * 10)
  }
  return '+91' + num
}

function randomAlphaNum(length) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let result = ''
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

async function main() {
  console.log('🌱 Starting database seeding...')

  const superAdminPassword = 'Sadmin123'
  const superAdminHash = await bcrypt.hash(superAdminPassword, 10)

  // Create superadmin user
  const superAdmin = await prisma.user.upsert({
    where: { email: 'superadmin@chitfund.com' },
    update: {},
    create: {
      email: 'superadmin@chitfund.com',
      password: superAdminHash,
      role: 'SUPER_ADMIN'
    }
  })
  console.log(`✅ Super Admin created: ${superAdmin.email}`)

  const adminPassword = 'Admin123'
  const adminHash = await bcrypt.hash(adminPassword, 10)

  // Create normal admin
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@chitfund.com' },
    update: {},
    create: {
      email: 'admin@chitfund.com',
      password: adminHash,
      role: 'ADMIN',
      admin: {
        create: {
          name: 'Branch Manager',
          phone: '+919876543210',
          designation: 'Manager',
          branch: 'Main Branch'
        }
      }
    }
  })
  console.log(`✅ Admin user created: ${adminUser.email}`)

  // Create 20 chit schemes
  const chitPromises = []
  const today = new Date()
  for (let i = 1; i <= 20; i++) {
    const startDate = new Date(today)
    startDate.setMonth(today.getMonth() - 10 + i)
    const endDate = new Date(startDate)
    endDate.setMonth(startDate.getMonth() + 20)

    chitPromises.push(prisma.chit.create({
      data: {
        name: `Chit Scheme #${i}`,
        description: `Description of chit scheme number ${i}.`,
        totalAmount: 10000 + (i * 500),
        duration: 20,
        installment: (10000 + (i * 500)) / 20,
        startDate,
        endDate,
        maxMembers: 20,
      }
    }))
  }
  const chits = await Promise.all(chitPromises)
  console.log('✅ 20 chit schemes created.')

  // Create 100 customers with dummy data
  const customerPromises = []
  for (let i = 1; i <= 100; i++) {
    const custEmail = `customer${i}@example.com`
    const custPassword = await bcrypt.hash('Cust123#', 10)
    customerPromises.push(prisma.user.create({
      data: {
        email: custEmail,
        password: custPassword,
        role: 'CUSTOMER',
        customer: {
          create: {
            name: `Customer ${i}`,
            phone: randomPhone(),
            address: `Address for customer ${i}`,
            aadharNumber: (100000000000 + i).toString(),
            panNumber: 'PAN' + randomAlphaNum(5)
          }
        }
      }
    }))
  }
  const customers = await Promise.all(customerPromises)
  console.log('✅ 100 customers created.')

  // Create subscriptions assigning each customer 1-3 chit schemes
  for (const customerUser of customers) {
    const customer = await prisma.customer.findUnique({ where: { userId: customerUser.id } })

    const numSubs = 1 + Math.floor(Math.random() * 3)
    const subscribedChits = new Set()

    for (let i = 0; i < numSubs; i++) {
      let chitIndex
      do {
        chitIndex = Math.floor(Math.random() * chits.length)
      } while (subscribedChits.has(chitIndex))
      subscribedChits.add(chitIndex)

      const chit = chits[chitIndex]
      const today = new Date()
      const startDate = randomDate(chit.startDate, today)

      try {
        await prisma.subscription.create({
          data: {
            customerId: customer.id,
            chitId: chit.id,
            startDate,
            status: 'ACTIVE',
            joinedAt: new Date()
          }
        })
      } catch {
        // Ignore duplicate errors from unique constraint
      }
    }
  }
  console.log('✅ Subscriptions created for customers.')

  // Create 20 upcoming and 20 past auctions distributed over chit schemes
  const auctionPromises = []
  for (let i = 1; i <= 20; i++) {
    const chit = chits[i % chits.length]
    const futureDate = new Date(today)
    futureDate.setMonth(today.getMonth() + i)
    auctionPromises.push(prisma.auction.create({
      data: {
        chitId: chit.id,
        auctionDate: futureDate,
        startTime: new Date(futureDate.setHours(10, 0, 0, 0)),
        endTime: new Date(futureDate.setHours(16, 0, 0, 0)),
        status: 'SCHEDULED',
        minBid: 100,
        maxBid: 10000,
        description: `Upcoming auction for ${chit.name}`
      }
    }))
  }
  for (let i = 1; i <= 20; i++) {
    const chit = chits[i % chits.length]
    const pastDate = new Date(today)
    pastDate.setMonth(today.getMonth() - i)
    auctionPromises.push(prisma.auction.create({
      data: {
        chitId: chit.id,
        auctionDate: pastDate,
        startTime: new Date(pastDate.setHours(10, 0, 0, 0)),
        endTime: new Date(pastDate.setHours(16, 0, 0, 0)),
        status: 'COMPLETED',
        minBid: 100,
        maxBid: 10000,
        winningBid: 5000,
        description: `Past auction for ${chit.name}`
      }
    }))
  }
  await Promise.all(auctionPromises)
  console.log('✅ 40 auctions created.')

  // Create EMI entries for subscriptions (some past, some current)
  const allSubscriptions = await prisma.subscription.findMany({
    include: { chit: true }
  })

  for (const sub of allSubscriptions) {
    for (let monthOffset = -3; monthOffset <= sub.chit.duration; monthOffset++) {
      const emiDate = new Date(sub.startDate)
      emiDate.setMonth(emiDate.getMonth() + monthOffset)
      if (emiDate > new Date()) continue

      const statusRoll = Math.random()
      let status = 'PENDING'

      if (monthOffset < 0) {
        if (statusRoll > 0.5) status = 'PAID'
        else if (statusRoll > 0.3) status = 'MISSED'
      } else {
        if (statusRoll > 0.9) status = 'PAID'
      }

      try {
        await prisma.emiDetail.create({
          data: {
            customerId: sub.customerId,
            chitId: sub.chitId,
            amount: sub.chit.installment,
            dueDate: emiDate,
            paidDate: status === 'PAID' ? new Date(emiDate.getTime() + 24*60*60*1000) : null,
            status,
            penalty: status === 'MISSED' ? 100 : 0,
            notes: status === 'MISSED' ? 'Missed payment' : null
          }
        })
      } catch (err) {
        // ignore any duplicate/constraint errors
      }
    }
  }
  console.log('✅ EMI entries created.')

  console.log('🎉 Database seeding completed successfully.')
}

main()
  .catch(e => {
    console.error('❌ Error during seeding:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
