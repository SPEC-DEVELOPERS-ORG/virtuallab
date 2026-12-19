import Icon from "../../components/common/Icon.jsx";

export default function ExperimentSearch({ value, onChange }) {
  return (
    <label className="catalog-search">
      <Icon name="search" size={19} />
      <span className="sr-only">Search experiments</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search experiments, topics…"
      />
    </label>
  );
}
