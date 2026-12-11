require('dotenv').config();

const crypto = require('crypto');
const { connectDB, disconnectDB } = require('./config/db');
const User = require('./models/User');
const FAQ = require('./models/FAQ');
const Ticket = require('./models/Ticket');
const Message = require('./models/Message');
const bookingService = require('./services/bookingService');
const faqService = require('./services/faqService');
const logger = require('./utils/logger');

const DEFAULT_FAQS = [
  {
    category: 'Payment Issues',
    question: 'My payment was deducted but my ticket was not generated.',
    answer:
      'If your bank account or card was debited but no PNR/ticket appeared within 15 minutes, the transaction is usually marked as pending reconciliation. Do not make a duplicate payment immediately. Check My Bookings first; if the ticket is still missing after 30 minutes, our payment gateway automatically initiates a reversal within 5 to 7 business days. Please open a Payment Issues support ticket with your transaction reference and journey date so an agent can verify.',
  },
  {
    category: 'Ticket Cancellation',
    question: 'How can I cancel my bus ticket?',
    answer:
      'You can cancel a confirmed ticket from your BusCare AI / Bus Booking account under My Bookings at least 2 hours before scheduled departure (subject to operator policy). Standard cancellation slabs apply: 10% fee if cancelled 24+ hours prior, 25% fee between 12–24 hours, and 50% fee between 2–12 hours. Cancellations within 2 hours of departure are generally non-refundable.',
  },
  {
    category: 'Refund Status',
    question: 'When will I receive my refund?',
    answer:
      'Approved refunds are initiated immediately upon cancellation and typically reflect in your original payment method within 5 to 7 business days for UPI/debit/credit cards, and within 24 hours for wallet payments. Exact settlement timing depends on your issuing bank.',
  },
  {
    category: 'Boarding Point Issues',
    question: 'How can I change my boarding point?',
    answer:
      'Boarding point modifications are allowed up to 4 hours before departure if the bus operator supports alternate pickup stops along the same route. Open a Boarding Point Issues ticket with your Booking ID and requested pickup location so our support team can coordinate with the operator.',
  },
  {
    category: 'Seat Selection',
    question: 'I selected the wrong seat. Can I change it?',
    answer:
      'Direct seat swaps after ticket issuance are restricted by most operators. However, if you contact support at least 6 hours before departure, we can check seat availability with the operator or guide you on cancelling and rebooking your preferred seat.',
  },
  {
    category: 'Bus Delays',
    question: 'My bus is delayed. What should I do?',
    answer:
      'Check your operator SMS/live tracking link for updated ETA. If the bus is delayed by more than 45 minutes without operator communication, create a Bus Delays ticket with your Booking ID and boarding point so our team can contact the fleet coordinator directly.',
  },
  {
    category: 'Booking Issues',
    question: 'I cannot download my bus ticket.',
    answer:
      'You can re-download your e-ticket PDF anytime from Booking History or via your confirmation email. Ensure pop-up blockers are disabled and verify your Booking ID status is Confirmed. If the download still fails, submit a Booking Issues ticket.',
  },
  {
    category: 'Passenger Details',
    question: 'How can I change passenger details?',
    answer:
      'Minor spelling corrections (up to 2 characters) or phone number updates can be requested up to 6 hours before departure via a Passenger Details support ticket. Full passenger name transfers to another traveler are generally not permitted by operators for safety compliance.',
  },
  {
    category: 'Operator Complaints',
    question: 'How do I contact the bus operator?',
    answer:
      'Operator helpline numbers and bus attendant contacts are printed on your e-ticket and sent via SMS 2 hours prior to departure. If the operator number is unreachable or you experienced service issues, file an Operator Complaints ticket with your Booking ID.',
  },
  {
    category: 'Refund Status',
    question: 'I missed my bus. Can I get a refund?',
    answer:
      'Missed buses due to late passenger arrival are classified as a No-Show under standard operator policies and are not eligible for a refund. Exceptions apply only if the operator departed ahead of schedule or failed to stop at the designated boarding point—open a ticket with details to request an operator review.',
  },
];

const resolveSeedCredential = (envKey) =>
  process.env[envKey] || crypto.randomBytes(12).toString('base64url');

const seed = async () => {
  await connectDB();

  const demoAccounts = [
    {
      name: 'BusCare Admin',
      email: 'admin@buscare.ai',
      password: resolveSeedCredential('SEED_ADMIN_PASSWORD'),
      role: 'admin',
      phone: '+91-9000000001',
    },
    {
      name: 'Priya Support Agent',
      email: 'agent@buscare.ai',
      password: resolveSeedCredential('SEED_AGENT_PASSWORD'),
      role: 'agent',
      phone: '+91-9000000002',
    },
    {
      name: 'Arul Passenger',
      email: 'customer@buscare.ai',
      password: resolveSeedCredential('SEED_CUSTOMER_PASSWORD'),
      role: 'customer',
      phone: '+91-9000000003',
    },
  ];

  const userMap = {};
  for (const acc of demoAccounts) {
    let existing = await User.findOne({ email: acc.email });
    if (!existing) {
      existing = await User.create(acc);
      logger.info(`Created seed user: ${acc.email} (${acc.role})`);
    }
    userMap[acc.role] = existing;
  }

  // Seed demo bookings for customer
  const bookings = await bookingService.seedDemoBookingsForCustomer(userMap.customer._id);
  logger.info(`Customer has ${bookings.length} demo booking(s)`);

  // Seed FAQs (indexes into Pinecone automatically if OPENAI_API_KEY + PINECONE_API_KEY are set)
  const existingFaqCount = await FAQ.countDocuments();
  if (existingFaqCount === 0) {
    for (const item of DEFAULT_FAQS) {
      await faqService.createFAQ(item, { requireVectorSync: false });
    }
    logger.info(`Seeded ${DEFAULT_FAQS.length} bus booking FAQs`);
  }

  // Seed sample tickets if none exist
  const existingTicketCount = await Ticket.countDocuments();
  if (existingTicketCount === 0) {
    const sampleTicket = await Ticket.create({
      title: 'Boarding point landmark clarification for Chennai to Bengaluru bus',
      description:
        'I booked seat L4 and L5 on BlueLine Express Travels. Could you confirm the exact bay number at Koyambedu Omni Bus Terminus?',
      category: 'Boarding Point Issues',
      priority: 'Medium',
      status: 'In Progress',
      customer: userMap.customer._id,
      assignedAgent: userMap.agent._id,
      bookingId: bookings[0]?.bookingId || '',
    });

    await Message.create([
      {
        ticketId: sampleTicket._id,
        sender: userMap.customer._id,
        senderRole: 'customer',
        message: 'Could you please confirm Bay 4 vs Bay 6 for BlueLine Express?',
      },
      {
        ticketId: sampleTicket._id,
        sender: userMap.agent._id,
        senderRole: 'agent',
        message:
          'Hello Arul, your demo booking shows Koyambedu Omni Bus Terminus - Bay 4. Please arrive 20 minutes before departure.',
      },
    ]);
    logger.info('Seeded sample support ticket and conversation');
  }

  await disconnectDB();
  logger.info('Database seed complete.');
};

if (require.main === module) {
  seed().catch((err) => {
    logger.error('Seed failed', err.message);
    process.exit(1);
  });
}

module.exports = { DEFAULT_FAQS, seed };
