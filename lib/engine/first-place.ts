/*
 * Where a company opens its doors, by the kind of business it is.
 *
 * A bakery, a payments app and a scooter maker do not choose between the same three rooms. The first place is always
 * free, the second costs one unit and the third two; what each one gives follows the trade. Pure data.
 */
export type Place = { name: string; units: 0 | 1 | 2; morale: number; hype: number; users: number; detail: string; opened: string; source: string };
const p = (name: string, units: 0 | 1 | 2, morale: number, hype: number, users: number, detail: string, opened: string, source: string): Place => ({ name, units, morale, hype, users, detail, opened, source });

export const PLACES: Record<string, [Place, Place, Place]> = {
  marketplace: [
    p('Your own scooter and a phone', 0, 0, 0, 0, 'No shop at all. Buy from the kirana downstairs and ride.', 'The kirana owner lets you stack crates by his shutter.', 'The kirana owner gave them your number'),
    p('A corner of a kirana store', 1, 4, 0, 8, 'Two shelves and a shared fridge. His regulars become yours.', 'The owner wrote your name on a strip of cardboard.', 'A regular at the kirana asked who you were'),
    p('A small dark store on the main road', 2, 0, 9, 4, 'Room for sixty items, and a shutter everyone drives past.', 'Someone asked for milk before the paint was dry.', 'Someone saw the shutter with your name on it'),
  ],
  software: [
    p('The spare room', 0, 0, 0, 0, 'A desk, a router and a door that closes. Keep every rupee.', 'The dining table is your first desk.', 'An old colleague shared your link'),
    p('Two desks in a co-working space', 1, 8, 0, 0, 'Other founders to test it on, and someone to eat lunch with.', 'The founder at the next desk broke your demo in four minutes. Useful.', 'The team at the next desk sent someone over'),
    p('A demo table in a tech park lobby', 2, -3, 6, 14, 'Four thousand people walk past at lunch. You stand there all day.', 'Someone tried it standing up, holding a coffee.', 'Someone tried the demo on their lunch break'),
  ],
  fintech: [
    p('The spare room', 0, 0, 0, 0, 'Nobody trusts a payments company in a bedroom. Nobody has to know.', 'The dining table is your first desk.', 'A cousin who runs a shop agreed to try it'),
    p('A desk inside an accountant’s office', 1, 3, 4, 0, 'His clients bring their books, and their questions, past your desk.', 'The accountant introduces you as “the payments people”.', 'One of the accountant’s clients had a question'),
    p('A counter in the wholesale market', 2, -2, 3, 16, 'Three hundred shopkeepers a day, all of them counting cash.', 'A trader made you pay for your own chai with your own app.', 'A trader in the next lane was tired of counting cash'),
  ],
  food: [
    p('Your home kitchen', 0, 0, 0, 0, 'Two burners and a food licence. Keep every rupee for ingredients.', 'The whole building knows what you are cooking.', 'A neighbour followed the smell'),
    p('A shared kitchen, nights only', 1, 5, 0, 6, 'Proper equipment from ten at night, when the caterers leave.', 'The night cook showed you how to save on gas.', 'The night cook told his brother about you'),
    p('A cart outside the metro station', 2, -3, 8, 10, 'Every office worker in the area, twice a day, in a hurry.', 'You sold out before you found the price board.', 'Someone missed their train to try it'),
  ],
  brand: [
    p('The spare room, floor to ceiling', 0, 0, 0, 0, 'Stock under the bed. Keep every rupee for the first batch.', 'You can no longer open the cupboard.', 'A friend of a friend saw a photo'),
    p('A stall at the Sunday market', 1, 0, 5, 8, 'People pick it up, sniff it, argue about the price. You learn a lot.', 'Your first critic was eleven years old, and right.', 'Someone from the Sunday market came back'),
    p('A shelf in a good neighbourhood store', 2, 2, 10, 0, 'Eye level, next to brands ten times your size.', 'The store owner moved a famous brand down a shelf for you.', 'Someone found you next to a brand they already buy'),
  ],
  hardware: [
    p('The parking space downstairs', 0, 0, 0, 0, 'A tarpaulin, an extension lead and a patient landlord.', 'The watchman has already named the prototype.', 'The watchman told everyone'),
    p('A bench in an engineering college workshop', 1, 8, 2, 0, 'Lathes, students who work for curiosity, and a professor with opinions.', 'Six students stayed until midnight. Nobody asked them to.', 'A professor asked to buy the second one'),
    p('A service bay on the highway', 2, 0, 6, 9, 'People with a real problem stop here every hour.', 'A driver asked if you could fix his instead.', 'A driver stopped to ask what it was'),
  ],
  health: [
    p('Your phone and a borrowed room', 0, 0, 0, 0, 'Calls from home, visits in a room above a chemist.', 'The chemist sends up anyone who looks worried.', 'The chemist downstairs sent someone up'),
    p('Two evenings a week in a family clinic', 1, 4, 4, 0, 'The doctor’s name on the door does half the work.', 'The doctor’s patients trust you because she does.', 'The doctor told one of her patients about you'),
    p('A desk at a hospital gate', 2, -4, 4, 15, 'Families who have waited all day, and need an answer now.', 'You answered nine questions before you sat down.', 'A family at the hospital gate asked for help'),
  ],
  edu: [
    p('Your living room', 0, 0, 0, 0, 'Six students on the floor, one whiteboard, your mother’s snacks.', 'The snacks are getting better reviews than the lesson.', 'A parent in the building heard about it'),
    p('A classroom after school hours', 1, 6, 0, 7, 'Real desks from four o’clock, and a headmistress who checks on you.', 'The headmistress stayed for the whole first lesson.', 'The headmistress mentioned you at a parents’ meeting'),
    p('A room above the coaching lane', 2, 0, 8, 6, 'Every anxious parent in the city walks down this lane.', 'Your board is smaller than the others. People read it twice.', 'A parent saw your board in the coaching lane'),
  ],
  // trades that share a business type but not a first address
  agri: [
    p('Your uncle’s farm shed', 0, 0, 0, 0, 'Shade, a weighing scale and forty farmers who know your family.', 'Your uncle has already told every farmer in the lane.', 'A shopkeeper heard your tomatoes came straight from the farm'),
    p('A corner of a village collection centre', 1, 6, 0, 6, 'Farmers bring crates before sunrise. You learn who to trust.', 'By six in the morning you had weighed ninety crates.', 'The collection centre’s driver passed your number on'),
    p('A stall at the wholesale mandi', 2, -3, 7, 10, 'Every buyer in the city passes here between four and seven in the morning.', 'A trader told you your price was wrong. He was right.', 'A buyer stopped at your stall at five in the morning'),
  ],
  logistics: [
    p('A plastic chair at the truck stand', 0, 0, 0, 0, 'No office. The drivers are here anyway.', 'The tea stall is now your meeting room.', 'A driver said his client was looking for someone'),
    p('A desk in a transporter’s yard', 1, 5, 2, 0, 'He lends you a desk because you fixed his spreadsheet.', 'Four drivers taught you more than a year of reports.', 'The transporter passed on a job he could not take'),
    p('A booth at the industrial estate gate', 2, 0, 5, 11, 'Two hundred factories, all of them late with something.', 'A factory manager stopped before you had a price list.', 'A factory manager stopped at your booth'),
  ],
  prop: [
    p('Your phone and a scooter', 0, 0, 0, 0, 'Show flats all day, answer messages all night.', 'The watchmen know you by name already.', 'A watchman gave them your number'),
    p('A desk in a housing society office', 1, 4, 4, 0, 'The secretary vouches for you, which is worth more than an advertisement.', 'The secretary introduced you at the monthly meeting.', 'The society secretary recommended you'),
    p('A board at a busy junction', 2, 0, 9, 6, 'Everyone stuck at the light reads it twice.', 'Your phone rang before the glue was dry.', 'Someone read your board at the traffic light'),
  ],
};
/* the addresses above are Indian; other countries keep these until they have their own */
const ANYWHERE: [Place, Place, Place] = [
  p('Home lane', 0, 0, 0, 0, 'Use the spare room. Keep all your cash for your first order.', 'The dining table is your first desk. You kept the rest of your savings.', 'A neighbour shared your number'),
  p('Shared courtyard', 1, 8, 0, 0, 'Share equipment and a lunch table with the team next door.', 'The neighbours brought over two chairs and a pot of tea.', 'The team in the courtyard sent someone over'),
  p('Market road', 2, 0, 10, 0, 'Put your name where customers walk past every morning.', 'Someone stopped to read your sign before you even opened.', 'Someone saw your sign on Market road'),
];
/** By sector first, then by the kind of business. */
/** A founder who paid for a first address is not working from a free room, so no story may say that they are. */
export const paidPlace = (s: any): boolean => (s?.workplace?.site || 0) > 0;
export const placesFor = (sector: string, arch: string, india = true) => (india ? PLACES[sector] || PLACES[arch] || PLACES.software : ANYWHERE);
