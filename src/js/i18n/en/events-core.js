// EN: translations of events group core.
export default {
  ev_eco_finance_minister: {
    title: 'The Finance Minister Went Out for Bread',
    text: 'The Finance Minister has vanished along with the budget folder. The press secretary swears it is a planned business trip. The folder, rumor has it, contained the entire treasury.',
    options: [
      {
        label: 'Order an investigation',
        hint: 'Expensive, but honest',
        result: 'Auditors found the minister at a sanatorium. He claims he was conducting hands-on market research on bread.',
        delayed: ['The audit recovered part of the stolen funds: corruption in the bureaucracy has dropped noticeably.'],
      },
      {
        label: 'Say he is on vacation',
        hint: 'Quiet and cheap',
        result: 'The papers report that “the minister is resting.” The people laugh. The minister, they say, is laughing too — somewhere on the islands.',
      },
      {
        label: 'Appoint his wife as minister',
        hint: 'Family values',
        result: 'The minister’s wife settled in within a single day. The budget is back in trusted family hands.',
      },
    ],
  },
  ev_pol_generals_parade: {
    title: 'The Generals Want a Parade',
    text: 'The military command demands a grand parade. The generals hint that the army needs moral satisfaction. And new tanks. Mostly tanks.',
    options: [
      {
        label: 'Hold the parade',
        hint: 'The army is happy, the treasury weeps',
        result: 'The parade was brilliant. The tanks rolled in step, the generals smiled. The fuel bill arrived later.',
      },
      {
        label: 'Make do with a cadet drill',
        hint: 'Frugal',
        result: 'The cadets marched briskly. The generals took it as a personal insult.',
      },
      {
        label: 'Let the oligarchs sponsor it',
        hint: 'Other people’s money',
        result: 'The oligarchs paid for the parade and got seats in the front row. And, it seems, a couple of military contracts.',
      },
    ],
  },
  ev_int_imf_loan: {
    title: 'The IMF Offers a Loan',
    text: 'The International Monetary Fund is ready to lend on “moderate” terms: cut spending, raise fees, and smile for the camera. Especially about the smiling.',
    options: [
      {
        label: 'Take the loan',
        hint: 'Money now, displeasure later',
        result: 'The money hit the account. Literally the next day, so did the recommendations.',
        delayed: ['IMF loan repayments hit both the budget and the voters’ nerves.'],
      },
      {
        label: 'Decline with pride',
        hint: 'Sovereignty is priceless',
        result: 'You turned it down beautifully. The Fund took offense and is already drafting a report titled “On the Short-Sightedness of Ritimbania.”',
      },
    ],
  },
  ev_abs_donut_cult: {
    title: 'The Capital Bans Donuts',
    text: 'The city council has declared donuts an “ideologically questionable product.” The people took it as a personal insult and marched to the square with signs reading “Bring Back the Glaze!”',
    options: [
      {
        label: 'Legalize donuts',
        hint: 'The people rejoice',
        result: 'The square is celebrating. Bakeries are running three shifts. The nation’s nutritionists have declared a mourning period.',
      },
      {
        label: 'Uphold the ban',
        hint: 'Principled and unpopular',
        result: 'The council thanks you for your principle. The people have switched to pies and quiet resentment.',
      },
      {
        label: 'Replace donuts with pelmeni',
        hint: 'A compromise with consequences',
        result: 'A cunning move: the pelmeni lobby group is already counting its future profits.',
        delayed: ['The pelmeni fever has swept the country: queues, recipes, tourists.'],
      },
    ],
  },
  dm_army_budget: {
    title: 'The Army Demands a Raise',
    text: 'The generals arrived with a folder: “Troop maintenance is falling behind inflation.” In the folder, alongside the figures, was a photo of a new armored vehicle. Not for themselves, of course.',
    options: [
      {
        label: 'Allocate the funds',
        hint: 'The army is happy, the treasury is not',
        result: 'Rations have been upgraded. For the first time in a month, the generals look at you like a human being.',
      },
      {
        label: 'Refuse',
        hint: 'The army will take it personally',
        result: 'The generals left in silence. That silence will come back to you.',
        delayed: ['Army units are sabotaging orders: the officers’ discontent has spilled over.'],
      },
      {
        label: 'Pay the raise in weapons',
        hint: 'Barter, general style',
        result: 'The army was issued a batch of domestically built armored vehicles. On paper, they are gold-plated.',
      },
    ],
  },
  ev_per_trump_nobel_call: {
    title: 'A Phone Call from the Nobel Committee',
    text: 'Someone called from Oslo. They say they are “still reviewing the nomination,” but they have already drawn up a list of two names. You did not catch the second one — something about “world peace.”',
    options: [
      {
        label: 'Host a peace summit',
        hint: 'Expensive, but reputation',
        result: 'At the summit you managed to make peace between two countries. The cameras captured the historic handshake. And your smile.',
      },
      {
        label: 'Message them on social media',
        hint: 'A Nobel Prize via tweet',
        result: 'The post got a million likes. Oslo has not replied. Yet.',
      },
      {
        label: 'It’s all enemy plotting',
        hint: 'Never give up',
        result: 'You accused the Nobel Committee of bias. Your supporters are thrilled. Oslo is silent.',
      },
    ],
  },
};
