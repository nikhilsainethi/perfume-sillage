import type { ReactNode } from 'react';
import { CardBody, CardContainer, CardItem } from '@/components/ui/3d-card';

export function TiltBottle({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <CardContainer>
      <CardBody>
        <CardItem translateZ={10} className={className}>{children}</CardItem>
      </CardBody>
    </CardContainer>
  );
}
