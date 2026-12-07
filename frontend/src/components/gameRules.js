// The rules of each game. Kept in a plain .js file (not a component file),
// so the React fast-refresh rule stays happy.
export const RULES = {
  satte_pe_satta: {
    title: "Satte pe Satta",
    items: [
      "4 or 5 players. The full 52-card deck is dealt out.",
      "The holder of 7♥ starts with that card.",
      "A card can be played if it starts a new suit with a 7, or extends a suit on the table one step up or down. A is low, K is high.",
      "If you cannot play, you pass.",
      "The first player to empty their hand wins the round. Everyone else adds the values of the cards left in hand.",
      "Card values: A = 1, 2 to 10 = face value, J = 11, Q = 12, K = 13.",
      "Five rounds. The lowest total wins.",
    ],
  },
  five_three_two: {
    title: "5-3-2",
    items: [
      "3 players. 30 cards: A K Q J 10 9 8 of each suit, plus 7♥ and 7♠.",
      "Targets: dealer 2 tricks, trump chooser 5, third player 3.",
      "The target-5 player sees 5 cards and chooses the trump suit, then the rest are dealt.",
      "Follow the led suit if you can. If you cannot, play any card. A trump beats the other suits.",
      "After a round, a player who won more tricks than their target takes cards one at a time from players who fell short, and gives one back.",
      "Roles rotate each round. Six rounds. The highest total wins.",
    ],
  },
  asta_chamma: {
    title: "Asta Chamma",
    items: [
      "4 players, or 2 vs 2 in team mode. Each player has 4 tokens.",
      "Throw the cowrie shells: 4 open = 8 houses and an extra turn. 0 open = 4 houses and an extra turn. 1, 2 or 3 open = that many houses.",
      "Choose which token moves. A token cannot stop on another of your tokens on an outer house.",
      "Landing on an opponent's token cuts it: it goes back to its home, and you get an extra turn.",
      "Home houses (the cross marks) are safe. Nothing can be cut there.",
      "Tokens enter the inner houses only after your player has cut an opponent once.",
      "A token reaches the centre with the exact number.",
      "Single: the first to finish all four tokens gets 1st place. The others keep playing for the other places.",
      "Team: the first team with all 8 tokens home wins. A player with all four home skips one turn, then throws for the teammate.",
    ],
  },
  court: {
    title: "Court",
    items: [
      "4 players in 2 teams: Team 1 is players 1 and 3, Team 2 is players 2 and 4.",
      "36 cards (6 to A), 9 each. The player who gets the first card is the Sarkari.",
      "Bidding goes round from the Sarkari: bid 6 to 9, or pass. If nobody bids, the target is 5.",
      "The highest bidder chooses the trump suit. The Sarkari always leads the first trick.",
      "Follow suit if you can. The highest trump wins, otherwise the highest card of the led suit.",
      "If the target team wins its target in tricks, it scores the target. If it fails, the other team scores double the target.",
      "The first team to reach the winning score (50 or 100) wins.",
    ],
  },
  rummy: {
    title: "Rummy",
    items: [
      "2 players, 13 cards each, from a 52-card deck. The 27th card sets the Joker rank, and all four cards of that rank are Jokers.",
      "On your turn, draw from the face-down pile or the discard pile, then discard one card.",
      "Make groups of 3 or 4 cards: sets (same rank, different suits) or sequences (same suit, in a run). Jokers fill gaps.",
      "Go out when your 13 cards form valid groups of 3, 3, 3 and 4 cards.",
      "The winner scores the loser's loose card points (maximum 80).",
      "The first player to reach 500 wins the game.",
    ],
  },
  chourail: {
    title: "Chourail",
    items: [
      "2 or 4 players, 13 cards each. Arrange them into groups of 3, 3, 3 and 4 cards.",
      "Combinations, strongest first: Trail (three of a rank), Pure Sequence (three in a row, one suit), Sequence (three in a row), Colour (three of one suit), Pair, High Card.",
      "Group 1 is the strongest and Group 4 the weakest. Group 4's best three cards count.",
      "Round 1 shows Group 1, round 2 Group 2, and so on. The strongest group wins the round and collects the points of every card shown.",
      "Points: A, K, Q, J and 10 are 10 each. 9 to 2 are 5 each.",
      "A tie goes to the player who showed later.",
      "The first player to reach 500 wins.",
    ],
  },
};