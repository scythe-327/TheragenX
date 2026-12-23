package com.theragenx.caseintake;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.io.IOException;
import java.nio.file.NoSuchFileException;
import java.util.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = {"http://localhost:5173"})
public class CaseIntakeController {
  private final CaseIntakeService service;
  public CaseIntakeController(CaseIntakeService service){this.service=service;}
  @GetMapping("/catalog") public JsonNode catalog() throws IOException { return service.getCatalog(); }
  @GetMapping("/duplicates") public JsonNode duplicates() throws IOException { return service.getDuplicates(); }
  @GetMapping("/documents") public List<Map<String,Object>> documents() throws IOException { return service.listDocuments(); }
  @GetMapping("/documents/{id}") public ResponseEntity<?> document(@PathVariable String id) throws IOException { try{return ResponseEntity.ok(service.getDocument(id));}catch(NoSuchFileException e){return ResponseEntity.notFound().build();} }
  @PatchMapping("/documents/{id}/cases/{caseIndex}/fields/{fieldId}") public ResponseEntity<?> updateField(@PathVariable String id,@PathVariable int caseIndex,@PathVariable String fieldId,@RequestBody Map<String,Object> patch) throws IOException { try{return ResponseEntity.ok(service.updateField(id,caseIndex,fieldId,patch));}catch(NoSuchFileException e){return ResponseEntity.notFound().build();} }
}
