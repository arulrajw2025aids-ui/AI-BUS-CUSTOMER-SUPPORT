/**
 * Reusable mocks for OpenAI, Pinecone, and Redis in automated Jest tests.
 */

const createMockRedisClient = ({ failOnGet = false, failOnSet = false, failOnMulti = false } = {}) => {
  const store = new Map();

  return {
    _store: store,
    async get(key) {
      if (failOnGet) throw new Error('Simulated Redis GET failure');
      return store.has(key) ? store.get(key) : null;
    },
    async set(key, value) {
      if (failOnSet) throw new Error('Simulated Redis SET failure');
      store.set(key, value);
      return 'OK';
    },
    async del(keys) {
      const list = Array.isArray(keys) ? keys : [keys];
      let deleted = 0;
      for (const k of list) {
        if (store.delete(k)) deleted += 1;
      }
      return deleted;
    },
    async keys(pattern) {
      const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$');
      return Array.from(store.keys()).filter((k) => regex.test(k));
    },
    async *scanIterator({ MATCH = '*' } = {}) {
      const regex = new RegExp('^' + MATCH.replace(/\*/g, '.*') + '$');
      for (const k of store.keys()) {
        if (regex.test(k)) {
          yield k;
        }
      }
    },
    multi() {
      const ops = [];
      const chain = {
        incr(key) {
          ops.push(() => {
            if (failOnMulti) throw new Error('Simulated Redis MULTI failure');
            const nextVal = (Number(store.get(key)) || 0) + 1;
            store.set(key, String(nextVal));
            return nextVal;
          });
          return chain;
        },
        expire() {
          ops.push(() => 1);
          return chain;
        },
        async exec() {
          return ops.map((fn) => fn());
        },
      };
      return chain;
    },
    async quit() {
      store.clear();
    },
  };
};

const sampleVector = Array.from({ length: 8 }, (_, idx) => (idx + 1) * 0.1);

const samplePineconeMatches = [
  {
    id: 'faq-1-chunk-0',
    score: 0.91,
    metadata: {
      faqId: 'faq-1',
      question: 'When will I receive my refund?',
      category: 'Refund Status',
      text: 'Approved refunds are initiated immediately upon cancellation and typically reflect within 5 to 7 business days.',
      active: true,
    },
  },
  {
    id: 'faq-2-chunk-0',
    score: 0.78,
    metadata: {
      faqId: 'faq-2',
      question: 'How can I cancel my bus ticket?',
      category: 'Ticket Cancellation',
      text: 'You can cancel a confirmed ticket under My Bookings at least 2 hours before departure.',
      active: true,
    },
  },
];

module.exports = {
  createMockRedisClient,
  sampleVector,
  samplePineconeMatches,
};
