/* What counts as "the years after today" in a game.
 *
 * The game has written history for the years up to this one. In later years it invents the world's news (a recession,
 * a tariff, a funding boom) so those years are not empty.
 *
 * This is a fixed number and not the real calendar. The rule used to read the real year, so on 1 January 2027 every
 * company founded in 2026 quietly stopped getting news in its game-year 2027, the same save played differently on two
 * machines in different time zones around midnight, and every recorded game stopped replaying. A game has to play the
 * same on any day and on any machine. Raise the number only together with written history for the new year. */
export const WRITTEN_TO = 2026;
export const invented = (year: number) => year > WRITTEN_TO;
