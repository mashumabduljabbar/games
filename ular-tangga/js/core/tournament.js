import { generateId } from '../utils/helpers.js';

export function createTournament({ totalRounds = 3, players = [], config = {} }) {
  return {
    id: generateId('trn'),
    totalRounds,
    currentRound: 1,
    isTieBreakerRound: false,
    completed: false,
    championId: null,
    config,
    roundResults: [],
    standings: players.map(p => ({
      playerId: p.id,
      name: p.name,
      characterId: p.characterId,
      color: p.color,
      isBot: p.isBot,
      points: 0,
      firstPlaces: 0,
      secondPlaces: 0,
      thirdPlaces: 0,
      lastRank: players.length
    }))
  };
}

/**
 * Points = totalPlayers - rank + 1
 */
export function recordTournamentRound(tournament, rankedPlayerIds) {
  const n = tournament.standings.length;
  const roundEntry = {
    round: tournament.currentRound,
    isTieBreaker: tournament.isTieBreakerRound,
    rankings: rankedPlayerIds.map((id, idx) => ({
      playerId: id,
      rank: idx + 1,
      points: n - (idx + 1) + 1
    }))
  };
  tournament.roundResults.push(roundEntry);

  for (const r of roundEntry.rankings) {
    const row = tournament.standings.find(s => s.playerId === r.playerId);
    if (!row) continue;
    row.points += r.points;
    row.lastRank = r.rank;
    if (r.rank === 1) row.firstPlaces += 1;
    else if (r.rank === 2) row.secondPlaces += 1;
    else if (r.rank === 3) row.thirdPlaces += 1;
  }

  sortStandings(tournament.standings);

  if (tournament.currentRound >= tournament.totalRounds) {
    // Check tie at the top
    const top1 = tournament.standings[0];
    const top2 = tournament.standings[1];
    const stillTied = top2 &&
      top1.points === top2.points &&
      top1.firstPlaces === top2.firstPlaces &&
      top1.secondPlaces === top2.secondPlaces &&
      top1.thirdPlaces === top2.thirdPlaces &&
      top1.lastRank === top2.lastRank;

    if (stillTied) {
      tournament.isTieBreakerRound = true;
      tournament.currentRound += 1;
    } else {
      tournament.completed = true;
      tournament.championId = top1.playerId;
    }
  } else {
    tournament.currentRound += 1;
  }

  return tournament;
}

export function sortStandings(standings) {
  return standings.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.firstPlaces !== a.firstPlaces) return b.firstPlaces - a.firstPlaces;
    if (b.secondPlaces !== a.secondPlaces) return b.secondPlaces - a.secondPlaces;
    if (b.thirdPlaces !== a.thirdPlaces) return b.thirdPlaces - a.thirdPlaces;
    return a.lastRank - b.lastRank;
  });
}
