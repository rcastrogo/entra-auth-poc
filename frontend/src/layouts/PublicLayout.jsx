import RouteOutlet from '../components/RouteOutlet';
import Header from '../components/Header';
import Footer from '../components/Footer';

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
