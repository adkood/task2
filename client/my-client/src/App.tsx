import { useEffect } from 'react';
import { Doubts } from './pages/Doubts';
import { socketService } from './services/socket';

function App() {

  // useEffect(() => {
  //   socketService.connect();

  //   // Optional: Disconnect when the component unmounts
  //   return () => {
  //     socketService.disconnect();
  //   };
  // }, []);

  return (
    <Doubts />
  );
}

export default App;