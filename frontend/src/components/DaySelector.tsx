interface Props {
  date: string;
  onChange: (date: string) => void;
}

export default function DaySelector({ date, onChange }: Props) {
  return (
    <div className="row">
      <label htmlFor="plan-date">Planning for</label>
      <input
        id="plan-date"
        type="date"
        value={date}
        onChange={(e) => onChange(e.target.value)}
        style={{ width: 'auto' }}
      />
    </div>
  );
}
