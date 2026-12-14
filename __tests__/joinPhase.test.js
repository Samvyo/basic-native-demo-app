import {
  reduceJoinPhase,
  initialJoinPhase,
  JOINED_TEXT,
  APPROVAL_TEXT,
} from '../joinPhase';

const run = events =>
  events.reduce((s, e) => reduceJoinPhase(s, e), initialJoinPhase);

describe('join phase (events in, screen out)', () => {
  test('Join pressed: "Joining room..." and NOT "Call started" (joinRoom() only means sent)', () => {
    const s = run([{type: 'joinSent'}]);
    expect(s.phase).toBe('joining');
    expect(s.status).toBe('Joining room...');
  });

  test('locked room: waiting view with the SDK text, never "Call started"', () => {
    const s = run([
      {type: 'joinSent'},
      {type: 'joinWaiting', text: 'The room is locked. Please wait for the host.'},
    ]);
    expect(s.phase).toBe('waiting');
    expect(s.waitText).toBe('The room is locked. Please wait for the host.');
    expect(s.status).not.toBe(JOINED_TEXT);
  });

  test('admission (joinSuccess) ends the wait: in the call + "Call started"', () => {
    const s = run([
      {type: 'joinSent'},
      {type: 'joinWaiting', text: 'locked'},
      {type: 'joinSuccess'},
    ]);
    expect(s.phase).toBe('joined');
    expect(s.status).toBe(JOINED_TEXT);
    expect(s.waitText).toBe('');
  });

  test('joinSuccess without a wait: "Call started" comes from joinSuccess', () => {
    const s = run([{type: 'joinSent'}, {type: 'joinSuccess'}]);
    expect(s.phase).toBe('joined');
    expect(s.status).toBe(JOINED_TEXT);
  });

  test('wait became an approval wait: approval text, no waiting view', () => {
    const s = run([
      {type: 'joinSent'},
      {type: 'joinWaiting', text: 'locked'},
      {type: 'authenticationRequested'},
    ]);
    expect(s.phase).toBe('approval');
    expect(s.status).toBe(APPROVAL_TEXT);
    expect(s.waitText).toBe('');
  });

  test('denial: waiting view gone, the existing refusal message shows', () => {
    const s = run([
      {type: 'joinSent'},
      {type: 'joinWaiting', text: 'locked'},
      {type: 'joinRejected', code: 'MODERATOR_DENIED', reason: 'denied'},
    ]);
    expect(s.phase).toBe('joining');
    expect(s.status).toBe('Join refused: MODERATOR_DENIED');
  });

  test('a refusal that is retried keeps going (retry status shown)', () => {
    const s = run([
      {type: 'joinSent'},
      {type: 'joinRejected', code: 'X', reason: 'x'},
      {type: 'joinRetryScheduled', status: 'Join refused (x) - retry 1/3 in 5s'},
    ]);
    expect(s.phase).toBe('joining');
    expect(s.status).toBe('Join refused (x) - retry 1/3 in 5s');
  });

  test('leave / join failed resets to the start screen', () => {
    const s = run([
      {type: 'joinSent'},
      {type: 'joinWaiting', text: 'locked'},
      {type: 'reset'},
    ]);
    expect(s.phase).toBe('idle');
    expect(s.waitText).toBe('');
  });

  test('late events after leave or after joining are ignored', () => {
    const left = run([{type: 'joinSent'}, {type: 'reset'}, {type: 'joinWaiting', text: 'late'}]);
    expect(left.phase).toBe('idle');
    const joined = run([
      {type: 'joinSent'},
      {type: 'joinSuccess'},
      {type: 'joinWaiting', text: 'notice'},
      {type: 'authenticationRequested'},
    ]);
    expect(joined.phase).toBe('joined');
    expect(joined.status).toBe(JOINED_TEXT);
  });
});
