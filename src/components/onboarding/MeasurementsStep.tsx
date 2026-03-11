import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { BodyType, HeightUnit, WeightUnit } from "@/types";

type MeasurementsValue = {
  height: string;
  weight: string;
  bodyType: BodyType;
  chest: string;
  waist: string;
  hips: string;
};

type MeasurementsStepProps = {
  heightUnit: HeightUnit;
  weightUnit: WeightUnit;
  value: MeasurementsValue;
  onChange: (value: MeasurementsValue) => void;
};

export function MeasurementsStep({
  heightUnit,
  weightUnit,
  value,
  onChange,
}: MeasurementsStepProps) {
  function update<K extends keyof MeasurementsValue>(key: K, next: MeasurementsValue[K]) {
    onChange({
      ...value,
      [key]: next,
    });
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="height">Height ({heightUnit})</Label>
          <Input id="height" value={value.height} onChange={(event) => update("height", event.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="weight">Weight ({weightUnit})</Label>
          <Input id="weight" value={value.weight} onChange={(event) => update("weight", event.target.value)} />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="body-type">Body type</Label>
        <select
          id="body-type"
          value={value.bodyType}
          onChange={(event) => update("bodyType", event.target.value as BodyType)}
          className="h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
        >
          <option value="slim">slim</option>
          <option value="athletic">athletic</option>
          <option value="average">average</option>
          <option value="plus">plus</option>
        </select>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="chest">Chest (optional)</Label>
          <Input id="chest" value={value.chest} onChange={(event) => update("chest", event.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="waist">Waist (optional)</Label>
          <Input id="waist" value={value.waist} onChange={(event) => update("waist", event.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="hips">Hips (optional)</Label>
          <Input id="hips" value={value.hips} onChange={(event) => update("hips", event.target.value)} />
        </div>
      </div>
    </div>
  );
}
