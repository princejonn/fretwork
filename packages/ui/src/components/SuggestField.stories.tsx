import type { Meta, StoryObj } from "@storybook/react-vite";
import { useMemo, useState } from "react";
import { SuggestField, type SuggestOption } from "./SuggestField";

// A static stand-in catalog; the story fakes the server-side filter the real container does.
const CATALOG: SuggestOption[] = [
  { id: "art_1", name: "Metallica", songs: 192 },
  { id: "art_2", name: "Megadeth", songs: 88 },
  { id: "art_3", name: "Metal Church", songs: 21 },
  { id: "art_4", name: "Iron Maiden", songs: 140 },
  { id: "art_5", name: "Slayer", songs: 76 },
];

const meta = {
  title: "Inputs/SuggestField",
  component: SuggestField,
  args: {
    label: "Artist",
    value: [],
    onChange: () => undefined,
    options: [],
    inputValue: "",
    onInputChange: () => undefined,
    songsLabel: (n: number) => `${n} songs`,
  },
} satisfies Meta<typeof SuggestField>;

export default meta;
type Story = StoryObj<typeof meta>;

// Interactive: type ≥2 chars to filter the catalog; picks become chips with a song count each.
const Interactive = () => {
  const [value, setValue] = useState<SuggestOption[]>([]);
  const [input, setInput] = useState("");
  const q = input.trim().toLowerCase();
  const options = useMemo(
    () => (q.length >= 2 ? CATALOG.filter((o) => o.name.toLowerCase().includes(q)) : []),
    [q],
  );
  return (
    <div style={{ width: 360 }}>
      <SuggestField
        label="Artist"
        placeholder="Search artists…"
        value={value}
        onChange={setValue}
        options={options}
        inputValue={input}
        onInputChange={setInput}
        songsLabel={(n) => `${n} songs`}
        noOptionsText={q.length < 2 ? "Type at least 2 characters" : "No matches"}
      />
    </div>
  );
};

export const Default: Story = { render: () => <Interactive /> };

/** With two picks already selected (chips). */
export const WithSelections: Story = {
  render: () => {
    const Wrapper = () => {
      const [value, setValue] = useState<SuggestOption[]>([CATALOG[0], CATALOG[3]]);
      const [input, setInput] = useState("");
      return (
        <div style={{ width: 360 }}>
          <SuggestField
            label="Artist"
            value={value}
            onChange={setValue}
            options={[]}
            inputValue={input}
            onInputChange={setInput}
            songsLabel={(n) => `${n} songs`}
          />
        </div>
      );
    };
    return <Wrapper />;
  },
};
