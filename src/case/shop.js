// The two counters that sell something to eat. The purse holds what the investigator set out with and is not written down between visits.
export const COUNTERS = {
  cafe: { name: 'Café Wren', serve: 'The server sets down ', items: [['Desi pie', 6, 'Warm pastry with spiced filling.'], ['Coffee', 2, 'Dark, with a curl of steam.'], ['Black tea', 2, 'A small pot and a warmed cup.'], ['Butter toast', 3, 'Griddled and served in two thick slices.'], ['Plum tart', 4, 'Sweet fruit under a crisp crust.']] },
  bakery: { name: 'Three Loaves', serve: 'The baker wraps ', items: [['Seed loaf', 4, 'A floury crust and toasted seeds.'], ['Cinnamon bun', 3, 'Still warm from the oven.'], ['Oat biscuit', 2, 'Wrapped in brown paper.']] },
};
export const isDrink = (name) => name === 'Coffee' || name === 'Black tea';
export function createPurse(pence = 24) {
  let order = null;
  return {
    get pence() { return pence; }, get order() { return order; },
    // Returns what is said across the counter.
    buy(id, i) {
      const [name, price, text] = COUNTERS[id].items[i]; if (order) return 'Finish what you ordered before ordering again.'; if (price > pence) return 'You don’t have enough pennies for that.';
      pence -= price; order = { name, id }; return COUNTERS[id].serve + name + '. ' + text;
    },
    finish() { if (!order) return ''; const drink = isDrink(order.name); order = null; return drink ? 'You warm your hands on the cup, then take a sip.' : 'You finish the last bite and brush the crumbs away.'; },
  };
}
