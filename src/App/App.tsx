import Design from '@/App/components/Design';
import classes from './App.module.css';

const App = () => {

  return (
    <div className={classes.app}>
      <div className={classes.header}>
        Header
      </div>
      <div className={classes.icon}>
        <Design />
      </div>
      <div className={classes.controls}>Controls</div>
      <div className={classes.footer}>Footer</div>
    </div>
  )
}

export default App;
