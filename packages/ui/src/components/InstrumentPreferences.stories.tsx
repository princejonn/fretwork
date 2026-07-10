import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box, Typography } from "@mui/material";
import { useState } from "react";
import { InstrumentPreferences, type InstrumentChoice } from "./InstrumentPreferences";

const meta = {
  title: "Settings/InstrumentPreferences",
  component: InstrumentPreferences,
} satisfies Meta<typeof InstrumentPreferences>;

export default meta;
type Story = StoryObj<typeof meta>;

// Hardest-first, like the settings add-row.
const ALL_DIFFICULTIES = [
  { key: "expert", label: "Expert" },
  { key: "hard", label: "Hard" },
  { key: "medium", label: "Medium" },
  { key: "easy", label: "Easy" },
];

const ALL_INSTRUMENTS = [
  { key: "guitar", label: "Guitar" },
  { key: "bass", label: "Bass" },
  { key: "drums", label: "Drums" },
  { key: "vocals", label: "Vocals" },
  { key: "keys", label: "Keys" },
];

/** The PO's example: guitar required with Hard required + Expert>Medium>Easy preferred; drums with no
 *  tier preference. Fully interactive — add instruments, expand to edit tiers, toggle required, drag. */
export const Interactive: Story = {
  args: {
    instruments: [],
    availableInstruments: [],
    allDifficulties: ALL_DIFFICULTIES,
    onChange: () => undefined,
  },
  render: () => {
    const [instruments, setInstruments] = useState<InstrumentChoice[]>([
      {
        key: "guitar",
        label: "Guitar",
        required: true,
        difficulties: [
          { key: "expert", label: "Expert", required: false },
          { key: "hard", label: "Hard", required: true },
          { key: "medium", label: "Medium", required: false },
          { key: "easy", label: "Easy", required: false },
        ],
      },
      { key: "drums", label: "Drums", required: true, difficulties: [] },
    ]);
    const added = new Set(instruments.map((i) => i.key));

    return (
      <Box sx={{ maxWidth: 640, mx: "auto", p: 2 }}>
        <Typography
          variant="h6"
          sx={{ fontWeight: 700 }}
        >
          Instruments
        </Typography>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mb: 2 }}
        >
          The instruments you play, in priority order. Expand one to set its difficulty
          tiers — each can be preferred (ranks the pick) or required (a hard filter).
        </Typography>
        <InstrumentPreferences
          instruments={instruments}
          availableInstruments={ALL_INSTRUMENTS.filter((i) => !added.has(i.key))}
          allDifficulties={ALL_DIFFICULTIES}
          onChange={setInstruments}
        />
      </Box>
    );
  },
};

/** Empty state — nothing added yet. */
export const Empty: Story = {
  args: {
    instruments: [],
    availableInstruments: ALL_INSTRUMENTS,
    allDifficulties: ALL_DIFFICULTIES,
    onChange: () => undefined,
  },
  render: (args) => {
    const [instruments, setInstruments] = useState<InstrumentChoice[]>(args.instruments);
    const added = new Set(instruments.map((i) => i.key));
    return (
      <Box sx={{ maxWidth: 640, mx: "auto", p: 2 }}>
        <InstrumentPreferences
          {...args}
          instruments={instruments}
          availableInstruments={ALL_INSTRUMENTS.filter((i) => !added.has(i.key))}
          onChange={setInstruments}
        />
      </Box>
    );
  },
};
