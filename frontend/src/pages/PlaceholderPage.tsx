import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type PlaceholderPageProps = {
  title: string;
  onBackToOverview: () => void;
};

export function PlaceholderPage({
  title,
  onBackToOverview,
}: PlaceholderPageProps) {
  return (
    <Card className="p-2">
      <CardHeader>
        <CardTitle className="font-heading text-base font-bold text-[#1c302e]">
          {title}
        </CardTitle>
        <CardDescription>
          Esta seção está em construção e será padronizada com shadcn/ui nas
          próximas etapas.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button type="button" variant="outline" onClick={onBackToOverview}>
          <ArrowLeft /> Voltar para Visão geral
        </Button>
      </CardContent>
    </Card>
  );
}
