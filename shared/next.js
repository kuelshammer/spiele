// Who begins the next round: the loser, because the first move is an advantage.
// After a draw (winner 0) the last loser begins again. Without any loser so far, the players change.
// first: who began this round; points: the score with this round included.
export const nextFirst = (first, points, winner) =>
  winner ? 3 - winner : points[0] + points[1] ? first : 3 - first;
