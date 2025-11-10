import { Check } from "lucide-react";

export function ProgressStepper({ currentStep, steps }) {
  return (
    <div className="space-y-4">
      {steps.map((step, index) => {
        const isCompleted = currentStep > step.id;
        const isCurrent = currentStep === step.id;

        return (
          <div key={step.id} className="flex items-start">
            <div className="flex flex-col items-center mr-4">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                  isCompleted || isCurrent
                    ? "bg-primary text-primary-foreground"
                    : "bg-gray-200 text-gray-400"
                }`}
              >
                {isCompleted ? <Check className="w-5 h-5" /> : <span>{step.id}</span>}
              </div>
              {index < steps.length - 1 && (
                <div className={`w-0.5 h-12 transition-all ${isCompleted ? "bg-primary" : "bg-gray-200"}`} />
              )}
            </div>
            <div className="flex-1 pt-2">
              <p className={`${isCurrent ? "text-primary" : isCompleted ? "text-foreground" : "text-gray-400"}`}>
                {step.label}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
