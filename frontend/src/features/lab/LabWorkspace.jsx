
import { useMemo } from "react";
import CanvasWorkspace from "../canvas/components/LabWorkspace";
const EMPTY_OBJECT = {};

const COMPONENT_PRESENTATION = {
  battery_9v: {
    label: "9V Battery",
    icon: "🔋",
    description: "Electrical power source",
  },
  resistor_10: {
    label: "10Ω Resistor",
    icon: "🔲",
    description: "10-ohm resistance",
  },
  resistor_20: {
    label: "20Ω Resistor",
    icon: "🔲",
    description: "20-ohm resistance",
  },
  switch: {
    label: "Switch",
    icon: "🔘",
    description: "Opens or closes a circuit",
  },
  ammeter: {
    label: "Ammeter",
    icon: "📟",
    description: "Measures electric current",
  },
  voltmeter: {
    label: "Voltmeter",
    icon: "📟",
    description: "Measures voltage",
  },
  wire: {
    label: "Wire",
    icon: "〰️",
    description: "Electrical connection",
  },
  stopwatch: {
    label: "Stopwatch",
    icon: "⏱️",
    description: "Measures elapsed time",
  },
  protractor: {
    label: "Protractor",
    icon: "📐",
    description: "Measures angles",
  },
  length_slider: {
    label: "Length Slider",
    icon: "📏",
    description: "Adjusts pendulum length",
  },
  mass_slider: {
    label: "Mass Slider",
    icon: "⚖️",
    description: "Adjusts pendulum mass",
  },
  ruler: {
    label: "Ruler",
    icon: "📏",
    description: "Measures extension",
  },
  slotted_mass_0_5kg: {
    label: "0.5 kg Mass",
    icon: "⚖️",
    description: "Half-kilogram mass",
  },
  slotted_mass_1_0kg: {
    label: "1.0 kg Mass",
    icon: "⚖️",
    description: "One-kilogram mass",
  },
  spring_selector: {
    label: "Spring Selector",
    icon: "🌀",
    description: "Selects a spring",
  },
};

function createPaletteItems(canvasConfig = {}) {
  const availableItems =
    canvasConfig.availableComponents ??
    canvasConfig.availableTools ??
    [];

  return availableItems.map((type) => ({
    id: type,
    type,
    label: COMPONENT_PRESENTATION[type]?.label ?? type,
    icon: COMPONENT_PRESENTATION[type]?.icon ?? "🧪",
    description:
      COMPONENT_PRESENTATION[type]?.description ??
      "Laboratory component",
  }));
}

function calculateInitialMetrics(slug, canvasConfig) {
  const parameters = canvasConfig.initialParameters ?? {};

  switch (slug) {
    case "ohms-law": {
      const voltage = parameters.voltage ?? 0;
      const resistance = parameters.resistance ?? 0;

      return {
        voltage,
        resistance,
        current:
          resistance > 0 ? voltage / resistance : 0,
      };
    }

    case "simple-pendulum": {
      const length = parameters.length ?? 1;
      const angleDeg = parameters.angleDeg ?? 0;
      const gravity = canvasConfig.gravity ?? 9.81;

      return {
        length,
        angleDeg,
        period:
          length > 0 && gravity > 0
            ? 2 * Math.PI * Math.sqrt(length / gravity)
            : 0,
      };
    }

    case "hookes-law": {
      const mass = parameters.mass ?? 0;
      const springConstant = parameters.springConstant ?? 0;
      const gravity = canvasConfig.gravity ?? 9.81;

      return {
        mass,
        springConstant,
        extension:
          springConstant > 0
            ? (mass * gravity) / springConstant
            : 0,
      };
    }

    default:
      return {};
  }
}

function LabWorkspace({
  experiment,
  onWorkspaceStateChange,
  onComponentsChange,
}) {
  const canvasConfig = experiment?.canvasConfig ?? EMPTY_OBJECT;

  const items = useMemo(
    () => createPaletteItems(canvasConfig),
    [canvasConfig]
  );

  const metrics = useMemo(
    () => calculateInitialMetrics(experiment?.slug, canvasConfig),
    [experiment?.slug, canvasConfig]
  );

  if (!experiment?.slug) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
        Experiment information is missing or invalid.
      </div>
    );
  }

  return (
    <CanvasWorkspace
      key={experiment.slug}
      experimentSlug={experiment.slug}
      items={items}
      canvasConfig={canvasConfig}
      metrics={metrics}
      onWorkspaceStateChange={onWorkspaceStateChange}
      onComponentsChange={onComponentsChange}
    />
  );
}

export default LabWorkspace;
