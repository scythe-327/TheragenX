package com.theragenx.caseintake;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
public class CaseIntakeApplication {
  public static void main(String[] args) { SpringApplication.run(CaseIntakeApplication.class, args); }
  @Bean CommandLineRunner extractionRunner() { return args -> { if (Boolean.getBoolean("case-intake.pipeline")) { System.setProperty("case-intake.root", System.getProperty("case-intake.root", ".")); ExtractionPipeline.main(new String[]{System.getProperty("case-intake.catalog", "catalog/field_catalog.json"), "--lmstudio"}); if (Boolean.getBoolean("case-intake.pipeline-only")) System.exit(0); } }; }
}
