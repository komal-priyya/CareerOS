// Small, source-linked starter bank. Add entries only with a specific reference and review points.
const questions = [
  {
    id: 'react-state-snapshot', topic: 'React', tags: ['react', 'frontend'], difficulty: 'beginner',
    question: 'Why does reading a React state variable immediately after calling its setter still return the old value in the current event handler?',
    reviewPoints: ['State is a snapshot for each render.', 'Calling the setter schedules a new render; it does not change the current render’s variable.', 'For an update based on previous state, use the functional updater form.'],
    sourceTitle: 'React: State as a Snapshot', sourceUrl: 'https://react.dev/learn/state-as-a-snapshot',
  },
  {
    id: 'react-list-keys', topic: 'React', tags: ['react', 'frontend'], difficulty: 'beginner',
    question: 'Why do list items in React need stable keys, and what can go wrong if the array index is used when items can move?',
    reviewPoints: ['Keys let React identify items across renders.', 'A stable ID from the data is preferred.', 'An index key can associate state with the wrong item after insertion, deletion, or reordering.'],
    sourceTitle: 'React: Rendering Lists', sourceUrl: 'https://react.dev/learn/rendering-lists',
  },
  {
    id: 'react-effect-dependencies', topic: 'React', tags: ['react', 'frontend'], difficulty: 'intermediate',
    question: 'How should you choose dependencies for a React Effect, and what happens if a reactive value is omitted?',
    reviewPoints: ['Include reactive values read by the Effect.', 'An omitted dependency can leave the Effect using stale values.', 'Restructure the Effect if a dependency causes unwanted reruns instead of suppressing the lint rule.'],
    sourceTitle: 'React: Removing Effect Dependencies', sourceUrl: 'https://react.dev/learn/removing-effect-dependencies',
  },
  {
    id: 'js-closures', topic: 'JavaScript', tags: ['javascript', 'js', 'frontend'], difficulty: 'beginner',
    question: 'What is a JavaScript closure? Give a practical example of when it is useful.',
    reviewPoints: ['A function retains access to bindings from its surrounding lexical scope.', 'Those bindings remain accessible when the function runs later.', 'A useful example is a function factory or private state.'],
    sourceTitle: 'MDN: Closures', sourceUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures',
  },
  {
    id: 'js-promises', topic: 'JavaScript', tags: ['javascript', 'js', 'frontend'], difficulty: 'intermediate',
    question: 'What are the three states of a Promise, and how do you handle fulfillment and rejection?',
    reviewPoints: ['A Promise is pending, fulfilled, or rejected.', 'Use then/catch or await with try/catch to handle outcomes.', 'A rejected Promise needs an error handler or the rejection propagates.'],
    sourceTitle: 'MDN: Using promises', sourceUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises',
  },
  {
    id: 'js-event-loop', topic: 'JavaScript', tags: ['javascript', 'js', 'frontend'], difficulty: 'advanced',
    question: 'How does the JavaScript event loop allow asynchronous work without blocking the current call stack?',
    reviewPoints: ['Synchronous code runs on the call stack.', 'Completion of asynchronous work queues a job or callback.', 'Queued work runs when the current job completes and the stack is clear.'],
    sourceTitle: 'MDN: JavaScript execution model', sourceUrl: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Execution_model',
  },
  {
    id: 'http-idempotency', topic: 'HTTP', tags: ['http', 'api', 'backend'], difficulty: 'intermediate',
    question: 'What does it mean for an HTTP method to be idempotent? Compare PUT and POST.',
    reviewPoints: ['Repeating an idempotent request has the same intended effect as making it once.', 'PUT is idempotent by method semantics.', 'POST is not generally idempotent; server behavior can add safeguards such as idempotency keys.'],
    sourceTitle: 'MDN: HTTP request methods', sourceUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods',
  },
  {
    id: 'http-caching', topic: 'HTTP', tags: ['http', 'api', 'backend'], difficulty: 'intermediate',
    question: 'What is the difference between a private and a shared HTTP cache, and why does that matter for personalized responses?',
    reviewPoints: ['A private cache is dedicated to one user agent.', 'A shared cache can serve multiple users.', 'Personalized responses need cache directives that prevent inappropriate sharing.'],
    sourceTitle: 'MDN: HTTP caching', sourceUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching',
  },
];

const normalize = (value) => String(value || '').trim().toLowerCase();
function selectQuestions({ topic, difficulty, count }) {
  const query = normalize(topic);
  const matches = questions.filter((item) => item.tags.some((tag) => tag === query || tag.includes(query) || query.includes(tag)));
  const ranked = matches.sort((a, b) => (a.difficulty === difficulty ? -1 : 0) - (b.difficulty === difficulty ? -1 : 0));
  return ranked.slice(0, count).map((item) => ({
    questionId: item.id, question: item.question, answer: '', sourceType: 'bank', sourceTitle: item.sourceTitle,
    sourceUrl: item.sourceUrl, reviewPoints: item.reviewPoints, excerpt: '',
  }));
}

module.exports = { selectQuestions, questions };
