import RouteOutlet from './RouteOutlet';
import Header from '../components/layout/Header';
import Footer from '../components/layout/Footer';

export default function PublicLayout() {
  return (
    <div className="flex flex-col">
      <Header />
      <main className="mx-auto w-full px-4 py-8">  
        <RouteOutlet />
      </main>
      <Footer />
    </div>
  );
}
