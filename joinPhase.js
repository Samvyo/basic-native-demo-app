// Join phase of the demo's call screen: SDK events in, what the screen shows out.
//
// `joinRoom()` resolves when the join is SENT, not when you are in the call. A locked or
// not-started room holds the join in a waiting room (`joinWaiting`), a moderator-approval room asks
// a person (`authenticationRequested`); only `joinSuccess` (the roster) means "in the call".
//
// reduceJoinPhase(state, event) -> { phase, waitText, status }
//   phase    'idle' | 'joining' | 'waiting' | 'approval' | 'joined'
//   waitText the SDK's sentence while phase is 'waiting' (else '')
//   status   the status line to show, or null = leave the current line as it is
//
// Event types: joinSent, joinWaiting {text}, authenticationRequested, joinSuccess,
// joinRejected {code, reason}, joinRetryScheduled {status}, reset (leave, close, join failed).

export const WAITING_DEFAULT_TEXT = 'Waiting for the host to start the room.';
export const APPROVAL_TEXT = 'Waiting for the host to let you in';
export const JOINED_TEXT = 'Call started successfully!';

export const initialJoinPhase = {phase: 'idle', waitText: '', status: null};

const PENDING = ['joining', 'waiting', 'approval'];

export function reduceJoinPhase(state, event) {
  const phase = state ? state.phase : 'idle';
  switch (event.type) {
    case 'joinSent':
      return {phase: 'joining', waitText: '', status: 'Joining room...'};
    case 'joinWaiting':
      // Only a join that is still pending can wait; a late event after leave / join is ignored.
      if (phase !== 'joining' && phase !== 'waiting') {
        return state;
      }
      return {
        phase: 'waiting',
        waitText: event.text || WAITING_DEFAULT_TEXT,
        status: event.text || WAITING_DEFAULT_TEXT,
      };
    case 'authenticationRequested':
      if (!PENDING.includes(phase)) {
        return state;
      }
      return {phase: 'approval', waitText: '', status: APPROVAL_TEXT};
    case 'joinSuccess':
      if (!PENDING.includes(phase)) {
        return state;
      }
      return {phase: 'joined', waitText: '', status: JOINED_TEXT};
    case 'joinRejected':
      if (!PENDING.includes(phase)) {
        return state;
      }
      // A retriable refusal is retried (joinRetryScheduled); a final one is followed by joinFailed
      // (reset). Either way the waiting view is gone and the refusal is shown.
      return {
        phase: 'joining',
        waitText: '',
        status: `Join refused: ${event.code || event.reason}`,
      };
    case 'joinRetryScheduled':
      if (!PENDING.includes(phase)) {
        return state;
      }
      return {phase: 'joining', waitText: '', status: event.status};
    case 'reset':
      return {phase: 'idle', waitText: '', status: null};
    default:
      return state;
  }
}
