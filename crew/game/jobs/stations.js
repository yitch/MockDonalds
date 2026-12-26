// SPDX-License-Identifier: AGPL-3.0-only
const templates = {
  table: {
    title: "Clean a dining table",
    steps: [{
      task: "wipe",
      tool: "blue"
    }]
  },
  spill: {
    title: "Mop the floor",
    steps: [{
      task: "mop",
      tool: "mop"
    }]
  },
  bin: {
    title: "Empty and reline the lobby bin",
    steps: [{
      task: "remove",
      empty: true
    }, {
      task: "dispose",
      station: "waste",
      tool: "bag"
    }, {
      task: "wash",
      station: "wash"
    }, {
      task: "replace",
      tool: "liner"
    }]
  },
  toilet: {
    title: "Clean the restroom",
    steps: [{
      task: "toilet",
      tool: "red"
    }]
  },
  shelf: {
    title: "Clean the service shelf",
    steps: [{
      task: "inside",
      tool: "green"
    }]
  }
};
// Each meal owns a shelf. Production tickets fill its slots, assembly consumes them.

// Each meal owns a shelf. Production tickets fill its slots, assembly consumes them.
const counters = {
  hot: 'drinks',
  cold: 'drinks',
  fries: 'fryer',
  burger: 'grill',
  pack: 'assembly'
};

const stationNames = {
  hot: 'Hot drinks',
  cold: 'Cold drinks',
  fries: 'Fries',
  burger: 'Burgers',
  pack: 'Assembly'
};

const sizes = ['Small', 'Medium', 'Large'];

for (const type of Object.keys(counters)) {
  templates[type] = {
    title: stationNames[type],
    steps: [{
      task: 'serve'
    }]
  };
}
// Proficiency follows the employee. Snapshot the pace when a recipe is started.

export { counters, sizes, stationNames, templates };
