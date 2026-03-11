import { Label } from "@/components/ui/label";
import type { HeightUnit, WeightUnit } from "@/types";

type UnitsStepProps = {
  heightUnit: HeightUnit;
  weightUnit: WeightUnit;
  onHeightUnitChange: (value: HeightUnit) => void;
  onWeightUnitChange: (value: WeightUnit) => void;
};

export function UnitsStep({
  heightUnit,
  weightUnit,
  onHeightUnitChange,
  onWeightUnitChange,
}: UnitsStepProps) {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="height-unit">Height unit</Label>
        <select
          id="height-unit"
          value={heightUnit}
          onChange={(event) => onHeightUnitChange(event.target.value as HeightUnit)}
          className="h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
        >
          <option value="cm">cm</option>
          <option value="ft+in">ft+in</option>
          <option value="in">in</option>
        </select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="weight-unit">Weight unit</Label>
        <select
          id="weight-unit"
          value={weightUnit}
          onChange={(event) => onWeightUnitChange(event.target.value as WeightUnit)}
          className="h-10 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
        >
          <option value="kg">kg</option>
          <option value="lbs">lbs</option>
        </select>
      </div>
    </div>
  );
}
