import { apiFetch, type Schemas } from '../../shared/api/client';
import { useLoad } from '../../shared/api/useLoad';
import { ErrorBanner } from '../../shared/ui';
import { FanShowcase } from './fan3d/FanShowcase';
import { FanHero } from './fan/FanHero';
import { FanSteps, VillageStory } from './HomeStory';
import { DinhBoard } from './village/DinhBoard';
import { VillageTale } from './village/VillageTale';
import { VillageLane } from './village/VillageLane';
import './village/village.css';

function getHome(signal: AbortSignal) {
  return apiFetch<Schemas['HomeData']>('/home', { signal });
}

export default function HomePage() {
  const { resource, reload } = useLoad(getHome);
  const loading = resource.status === 'loading';
  const data = resource.status === 'ready' ? resource.data : undefined;
  return (
    <>
      <FanHero />
      <FanShowcase />
      <VillageStory />
      <FanSteps />
      {resource.status === 'error' ? (
        <div className="mx-auto w-full max-w-page px-4 py-14 sm:px-6">
          <ErrorBanner error={resource.error} onRetry={reload} />
        </div>
      ) : (
        <>
          {/* FR-SHOW-11: featured households and latest products share the lane, news and open
              requests share the village-hall board. */}
          <VillageLane
            loading={loading}
            showrooms={data?.featuredShowrooms ?? []}
            products={data?.latestProducts ?? []}
          />
          <DinhBoard loading={loading} news={data?.news ?? []} requests={data?.openRequests ?? []} />
        </>
      )}
      {resource.status !== 'error' && <VillageTale loading={loading} products={data?.latestProducts ?? []} />}
    </>
  );
}
