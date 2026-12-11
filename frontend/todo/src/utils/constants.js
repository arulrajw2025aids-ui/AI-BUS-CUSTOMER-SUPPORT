export const APP_NAME = 'BusCare AI';
export const APP_TAGLINE = 'Smart Support. Safer Journeys.';

export const SUPPORT_CATEGORIES = [
  'Booking Issues',
  'Payment Issues',
  'Ticket Cancellation',
  'Refund Status',
  'Bus Delays',
  'Boarding Point Issues',
  'Seat Selection',
  'Rescheduling',
  'Passenger Details',
  'Luggage Issues',
  'Operator Complaints',
  'Other Issues',
];

export const TICKET_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
export const TICKET_STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];

export const SAMPLE_CUSTOMER_QUESTIONS = [
  'My payment was deducted but my ticket was not generated.',
  'How can I cancel my bus ticket?',
  'When will I receive my refund?',
  'How can I change my boarding point?',
  'I selected the wrong seat. Can I change it?',
  'My bus is delayed. What should I do?',
  'I cannot download my bus ticket.',
  'How can I change passenger details?',
  'How do I contact the bus operator?',
  'I missed my bus. Can I get a refund?',
];

export const getDashboardPathByRole = (role) => {
  if (role === 'admin') return '/admin';
  if (role === 'agent') return '/agent';
  return '/dashboard';
};
