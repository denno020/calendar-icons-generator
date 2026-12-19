import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import classes from './CascadeProbe.module.css';

export type CascadeProbeProps = {
  readonly label: string;
};

/** Test fixture for ADR-014: a module class overrides a vendored utility, and module CSS and vendored components share the tokens. */
const CascadeProbe = ({ label }: CascadeProbeProps) => {
  return (
    <div className={classes.surface} data-testid="surface">
      <Button className={classes.override}>{label}</Button>
      <Button>{`${label} (plain)`}</Button>
      <Card data-testid="card">{label}</Card>
    </div>
  );
};

export default CascadeProbe;
