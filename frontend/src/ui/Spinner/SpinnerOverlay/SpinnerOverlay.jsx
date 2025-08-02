import Spinner from '../Spinner.jsx';

import styles from './SpinnerOverlay.module.css';

const SpinnerOverlay = () => {
  return (
    <div className={`${styles.spinner__overlay}`}>
      <Spinner />
    </div>
  );
};

export default SpinnerOverlay;
