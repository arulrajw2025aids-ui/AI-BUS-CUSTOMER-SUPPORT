/**
 * Comprehensive Bus AI Customer Support Knowledge Base (30 Indian Bus Travel FAQs).
 * Used for Pinecone vector ingestion and Retrieval-Augmented Generation (RAG).
 */
const busSupportFaqs = [
  {
    id: 'bus-faq-001',
    category: 'Bus ticket booking',
    question: 'How do I book a bus ticket online?',
    answer:
      'To book a bus ticket, select your origin city (e.g., Chennai), destination city (e.g., Coimbatore), and travel date, choose your preferred bus operator and boarding point, pick an available seat, enter passenger details, and complete payment via UPI, debit/credit card, or net banking. Your e-ticket and PNR are sent immediately via SMS and email.',
    keywords: ['book ticket', 'online booking', 'chennai to coimbatore', 'bus reservation', 'e-ticket'],
  },
  {
    id: 'bus-faq-002',
    category: 'Ticket cancellation',
    question: 'How can I cancel my bus ticket?',
    answer:
      'You can cancel your confirmed bus ticket from the Booking History or My Bookings section by entering your Booking ID/PNR and selecting Cancel Ticket. Cancellations are permitted up to 2 hours before the scheduled departure time, subject to operator cancellation slabs.',
    keywords: ['cancel ticket', 'cancellation', 'pnr', 'booking history', 'stop travel'],
  },
  {
    id: 'bus-faq-003',
    category: 'Ticket refund policies',
    question: 'Can I get a refund if I cancel my bus ticket?',
    answer:
      'Yes, partial or full refunds apply based on how early you cancel before scheduled departure: 90% refund (10% cancellation fee) when cancelled 24+ hours ahead, 75% refund between 12 and 24 hours prior, and 50% refund between 2 and 12 hours prior. Tickets cancelled within 2 hours of departure or marked No-Show are non-refundable.',
    keywords: ['refund policy', 'cancellation charges', 'refund percentage', 'no show', 'deduction'],
  },
  {
    id: 'bus-faq-004',
    category: 'Bus timings and schedules',
    question: 'What are the usual bus timings for Chennai to Coimbatore and Coimbatore to Bangalore routes?',
    answer:
      'Daytime express buses between Chennai and Coimbatore operate from 06:00 AM to 02:30 PM, while overnight AC Sleeper and Volvo coaches depart between 08:30 PM and 11:45 PM (approx. 8 to 9 hours travel time). Coimbatore to Bangalore buses run every 45 minutes from 05:30 AM to 11:30 PM (approx. 6.5 to 7.5 hours). Exact departure times depend on the selected operator.',
    keywords: ['bus timings', 'schedule', 'departure time', 'chennai to coimbatore', 'coimbatore to bangalore'],
  },
  {
    id: 'bus-faq-005',
    category: 'Bus route information',
    question: 'Which major highways and intermediate stops are covered on Chennai to Madurai and Nagercoil to Chennai routes?',
    answer:
      'Chennai to Madurai buses primarily travel via NH-38 through Tindivanam, Villupuram, Ulundurpet, Trichy, and Melur (approx. 7.5 to 8.5 hours). Nagercoil to Chennai overnight services run via Tirunelveli, Kovilpatti, Madurai, Trichy, and Villupuram (approx. 11 to 12 hours). Route details and rest-stop durations appear on your e-ticket.',
    keywords: ['bus route', 'highway', 'chennai to madurai', 'nagercoil to chennai', 'stops'],
  },
  {
    id: 'bus-faq-006',
    category: 'Boarding points',
    question: 'Where are the main boarding points in Chennai, Coimbatore, and Bangalore, and can I change mine?',
    answer:
      'Major boarding points include Koyambedu (CMBT), Kilambakkam (KCBT), Guindy, and Tambaram in Chennai; Gandhipuram, Omni Bus Stand, Neelambur, and Hopes College in Coimbatore; and Majestic, Madiwala, Silk Board, and Electronic City in Bangalore. Boarding point changes on the same route are permitted up to 4 hours before departure through a support ticket.',
    keywords: ['boarding point', 'pickup location', 'kilambakkam', 'koyambedu', 'gandhipuram', 'madiwala'],
  },
  {
    id: 'bus-faq-007',
    category: 'Dropping points',
    question: 'How do I check or request an alternate dropping point?',
    answer:
      'All permitted dropping points for your bus service are listed on your e-ticket confirmation. Drivers only stop at scheduled operator-approved dropping points along the highway or city terminal. If you need to alight at an earlier listed stop on the same route, inform the bus attendant at boarding.',
    keywords: ['dropping point', 'drop off', 'destination stop', 'alight', 'terminal'],
  },
  {
    id: 'bus-faq-008',
    category: 'Bus tracking and live location',
    question: 'How can I track my bus live location before boarding?',
    answer:
      'A live GPS tracking link is sent via SMS and email 1 hour prior to your scheduled departure, and is also visible inside your Booking History details for active Confirmed journeys. If GPS signal is temporarily unavailable on highway stretches, please contact the operator attendant number listed on your ticket.',
    keywords: ['live tracking', 'gps', 'bus location', 'track bus', 'eta'],
  },
  {
    id: 'bus-faq-009',
    category: 'Seat availability',
    question: 'How do I check real-time seat availability for a bus?',
    answer:
      'Search your source, destination, and journey date on the booking portal to view live upper/lower deck seat maps. Green seats indicate available berths/seats, grey seats are already booked, and pink seats are reserved for female passengers.',
    keywords: ['seat availability', 'seat map', 'vacant seats', 'pink seat', 'berth'],
  },
  {
    id: 'bus-faq-010',
    category: 'Seat selection',
    question: 'I selected the wrong seat while booking. Can I change my seat?',
    answer:
      'Direct seat swaps after ticket generation are generally restricted by bus operators. However, if you raise a Seat Selection support ticket at least 6 hours before departure, our team can check with the operator if an unbooked seat adjustment is possible, or guide you on cancelling and rebooking.',
    keywords: ['wrong seat', 'change seat', 'seat selection', 'swap berth', 'window seat'],
  },
  {
    id: 'bus-faq-011',
    category: 'AC and Non-AC buses',
    question: 'What is the difference between AC and Non-AC buses on intercity routes?',
    answer:
      'AC buses (Volvo Multi-Axle, BharatBenz AC, AC Sleeper) offer climate-controlled cabins, sealed tinted windows, reading lamps, and blankets on overnight routes like Nagercoil to Chennai. Non-AC buses (Express Seater and Non-AC Sleeper) have openable windows, lower fares, and are ideal for shorter daytime trips.',
    keywords: ['ac bus', 'non ac', 'volvo', 'blanket', 'climate control'],
  },
  {
    id: 'bus-faq-012',
    category: 'Sleeper and Seater buses',
    question: 'Should I choose a Sleeper or Semi-Sleeper Seater bus?',
    answer:
      'Sleeper buses provide flat 180-degree berths (Upper and Lower deck, single or double) recommended for overnight journeys over 6 hours such as Chennai to Madurai or Nagercoil to Chennai. Seater and Semi-Sleeper pushback coaches are ideal for daytime journeys like Coimbatore to Bangalore.',
    keywords: ['sleeper', 'seater', 'semi sleeper', 'upper berth', 'lower berth'],
  },
  {
    id: 'bus-faq-013',
    category: 'Luggage policies',
    question: 'How much luggage am I allowed to carry on the bus?',
    answer:
      'Each ticketed passenger is permitted up to 15 kg of cabin/hand baggage (fits in overhead racks) and up to 20 kg of check-in luggage stored in the undercarriage boot. Hazardous, flammable, or illegal items are strictly prohibited.',
    keywords: ['luggage limit', 'baggage allowance', 'weight limit', 'cabin bag', 'boot space'],
  },
  {
    id: 'bus-faq-014',
    category: 'Extra luggage charges',
    question: 'Are there extra charges for oversized or additional luggage?',
    answer:
      'Luggage exceeding the standard 20 kg check-in allowance, commercial parcels, bicycles, or large cartons are subject to operator discretion and nominal extra luggage fees payable directly at the boarding counter based on boot space availability.',
    keywords: ['extra luggage', 'excess baggage', 'oversized bag', 'luggage charges', 'parcel'],
  },
  {
    id: 'bus-faq-015',
    category: 'Passenger details correction',
    question: 'How can I correct a spelling mistake in passenger name, age, or phone number?',
    answer:
      'Minor name spelling corrections (up to 2 characters), gender/age fixes, or mobile number updates can be requested up to 6 hours before departure by submitting a Passenger Details support ticket with your Booking ID. Full ticket transfers to a different person are not allowed.',
    keywords: ['passenger name', 'spelling mistake', 'edit details', 'phone number update', 'transfer ticket'],
  },
  {
    id: 'bus-faq-016',
    category: 'Ticket confirmation',
    question: 'I did not receive my bus ticket confirmation SMS or email. What should I do?',
    answer:
      'First check your spam/promotions folder and verify the Booking History section in your account. You can re-download your PDF e-ticket directly from Booking History. If the ticket does not appear after 15 minutes despite payment, raise a Booking Issues ticket with your payment reference.',
    keywords: ['ticket confirmation', 'did not receive ticket', 'download pdf', 'sms', 'email'],
  },
  {
    id: 'bus-faq-017',
    category: 'PNR status',
    question: 'How can I check my bus ticket PNR status?',
    answer:
      'Your PNR / Booking ID (such as BUS-2026-1001) is printed at the top of your e-ticket and confirmation SMS. Log in to BusCare AI and open Booking History to view real-time booking status (Confirmed, Cancelled, Pending, or Completed) and payment status.',
    keywords: ['pnr status', 'booking id', 'check ticket status', 'confirmed', 'ticket lookup'],
  },
  {
    id: 'bus-faq-018',
    category: 'Payment failures',
    question: 'My payment was deducted from my bank account, but my ticket was not generated. What should I do?',
    answer:
      'When UPI, card, or net banking payments are debited without instant ticket generation, the transaction is placed in payment gateway reconciliation. Please wait 15 to 30 minutes and check Booking History before making another payment. Failed bookings are auto-reversed, or you can open a Payment Issues ticket with your UTR/transaction reference.',
    keywords: ['payment deducted', 'payment failure', 'upi failed', 'no ticket generated', 'double debit'],
  },
  {
    id: 'bus-faq-019',
    category: 'Payment refunds',
    question: 'When will I receive my refund for a cancelled ticket or failed payment?',
    answer:
      'Refunds for cancelled tickets and failed payment debits are initiated immediately by our system and take 5 to 7 business days to credit to bank accounts, debit/credit cards, or UPI, and within 24 hours for wallet payments. Exact credit timing depends on your issuing bank.',
    keywords: ['when refund', 'refund timeline', '5 to 7 days', 'bank credit', 'refund status'],
  },
  {
    id: 'bus-faq-020',
    category: 'Discount coupons',
    question: 'How do I apply a discount coupon or promo code on my bus booking?',
    answer:
      'On the payment summary screen before checkout, enter your active promo code in the Apply Coupon box and click Apply. Only one promo code can be applied per booking, and coupon discounts are non-transferable and excluded from refund calculations if you cancel.',
    keywords: ['discount coupon', 'promo code', 'offer', 'voucher', 'cashback'],
  },
  {
    id: 'bus-faq-021',
    category: 'Senior citizen discounts',
    question: 'Are senior citizen discounts available on bus tickets?',
    answer:
      'Select state transport undertakings and participating private operators offer a 10% to 15% senior citizen concession for passengers aged 60 and above. Carry a valid government photo ID (Aadhaar, PAN, or Passport) showing date of birth during boarding for verification.',
    keywords: ['senior citizen', 'elderly discount', 'age 60', 'concession', 'id proof'],
  },
  {
    id: 'bus-faq-022',
    category: 'Student discounts',
    question: 'Do students get discounts on intercity bus bookings?',
    answer:
      'Participating operators offer seasonal student promo codes (typically up to 10% off base fare on routes such as Chennai to Coimbatore or Coimbatore to Bangalore). Valid college or university ID must be presented if requested by the conductor at boarding.',
    keywords: ['student discount', 'college id', 'student offer', 'youth fare'],
  },
  {
    id: 'bus-faq-023',
    category: 'Women passenger safety',
    question: 'What safety measures are provided for solo women passengers?',
    answer:
      'Solo female passengers have dedicated pink-marked seats that can only be booked alongside another female passenger. Buses feature CCTV surveillance on major Volvo/Sleeper fleets, GPS live tracking shareable with family, and priority 24/7 women safety helpline escalation.',
    keywords: ['women safety', 'female passenger', 'pink seat', 'solo female', 'cctv'],
  },
  {
    id: 'bus-faq-024',
    category: 'Lost belongings',
    question: 'I left my bag or phone on the bus. How can I recover lost belongings?',
    answer:
      'Immediately create a Luggage Issues support ticket with your Booking ID, seat number, bus operator name, and item description, and call the operator fleet office listed on your e-ticket. Operators hold found items at the destination depot (such as Koyambedu or Coimbatore Omni Stand) for 7 days for verified pickup.',
    keywords: ['lost luggage', 'lost belongings', 'forgot bag', 'left phone', 'lost and found'],
  },
  {
    id: 'bus-faq-025',
    category: 'Driver contact information',
    question: 'How do I get the bus driver or attendant contact number?',
    answer:
      'The bus driver and attendant phone numbers along with the vehicle registration number are automatically sent via SMS 1 to 2 hours before departure. For safety, driver numbers are active only during the trip window. If you have not received the SMS within 1 hour of departure, contact customer support.',
    keywords: ['driver contact', 'attendant number', 'bus number', 'operator phone'],
  },
  {
    id: 'bus-faq-026',
    category: 'Bus delays',
    question: 'My bus is delayed at the boarding point. What should I do?',
    answer:
      'Check the live GPS tracking link sent via SMS for traffic or highway updates. If your bus is delayed by more than 45 minutes without operator notification, open a Bus Delays ticket with your Booking ID and boarding point so our support team can coordinate directly with the operator dispatch.',
    keywords: ['bus delayed', 'late arrival', 'delay', 'waiting at boarding', 'eta'],
  },
  {
    id: 'bus-faq-027',
    category: 'Bus breakdowns',
    question: 'What happens if the bus breaks down mid-journey?',
    answer:
      'In the event of a mechanical breakdown, the bus operator is responsible for arranging a replacement bus or shifting passengers to the next partner coach at no extra cost. If a replacement bus is delayed beyond 2 hours or you arrange alternate travel with operator confirmation, submit an Operator Complaints ticket for partial/full refund review.',
    keywords: ['breakdown', 'bus stopped', 'mechanical issue', 'replacement bus', 'stranded'],
  },
  {
    id: 'bus-faq-028',
    category: 'Rescheduling tickets',
    question: 'Can I reschedule or postpone my bus journey to another date?',
    answer:
      'Ticket rescheduling is available on select operators up to 6 hours before departure for a nominal date-change fee plus any fare difference. If your operator does not support direct rescheduling, you can cancel the existing ticket under standard cancellation rules and book a new journey.',
    keywords: ['reschedule', 'change date', 'postpone journey', 'prepone', 'modify trip'],
  },
  {
    id: 'bus-faq-029',
    category: 'Customer support contact',
    question: 'How can I contact BusCare AI human customer support?',
    answer:
      'You can reach our 24/7 customer support team anytime by creating a support ticket from your BusCare AI dashboard under Create Ticket. For urgent travel issues within 2 hours of departure, mark the ticket priority as High or Critical with your Booking ID for expedited agent assignment.',
    keywords: ['customer support', 'contact support', 'helpdesk', 'agent', 'create ticket'],
  },
  {
    id: 'bus-faq-030',
    category: 'Emergency assistance',
    question: 'What should I do in case of a medical or safety emergency during my bus trip?',
    answer:
      'For immediate medical, accident, or personal safety emergencies during travel, alert the bus driver/attendant right away and dial national emergency services (112) or highway helpline (1033). You can also submit a Critical priority ticket in BusCare AI with your Booking ID and live location so our operations desk alerts the operator fleet manager.',
    keywords: ['emergency', '112', 'medical help', 'safety alert', 'highway helpline'],
  },
];

module.exports = busSupportFaqs;
