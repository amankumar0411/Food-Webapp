package com.aman.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import org.springframework.web.server.ResponseStatusException;

import com.aman.config.AccessControl;
import com.aman.model.Food;
import com.aman.service.FoodService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/food")
public class FoodController {
	@Autowired
private FoodService fservice;
	@Autowired
	private AccessControl access;

	/** 404s if the dish does not exist, 403s unless the caller may manage it. */
	private Food manageableFood(String fid) {
		Food existing = fservice.getFidDetails(fid);
		if (existing == null) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Food item not found");
		}
		access.requireFoodAccess(existing);
		return existing;
	}

	@PostMapping("/add")
	public ResponseEntity<String> addData(@Valid @RequestBody Food f)
	{
		String msg="FOOD ADDED SUCCESSFULLY";
		// save() is an upsert on fid, so adding with an existing fid must pass the same ownership check
		Food existing = f.getFid() == null ? null : fservice.getFidDetails(f.getFid());
		if (existing != null) {
			access.requireFoodAccess(existing);
		}
		if (!access.isAdmin()) {
			// Merchants can only create dishes under their own restaurant
			String rid = access.merchantRestaurantId();
			if (rid == null) {
				throw new ResponseStatusException(HttpStatus.FORBIDDEN, "No restaurant is linked to your account");
			}
			f.setRestaurantId(rid);
			f.setRestaurantName(access.merchantRestaurantName());
		}
		fservice.addData(f);
		return new ResponseEntity<String>(msg,HttpStatus.CREATED);
	}
	@GetMapping("/fetch")
	public ResponseEntity<List<Food>> getData()
	{
		List<Food> flist=fservice.getData();
		return new ResponseEntity<List<Food>>(flist,HttpStatus.OK);
	}
	@GetMapping("/fetch/{fid}")
	public ResponseEntity<Food> getFidDetails(@PathVariable String fid)
	{
		Food f = fservice.getFidDetails(fid);
		if (f == null) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Food item not found");
		}
		return new ResponseEntity<Food>(f, HttpStatus.OK);
	}
	@DeleteMapping("/del/{fid}")
	public ResponseEntity<String> deleteData(@PathVariable String fid)
	{
		String msg="FOOD ITEM DELETED SUCCESSFULLY";
		manageableFood(fid);
		fservice.deleteData(fid);
		return new ResponseEntity<String>(msg,HttpStatus.OK);
	}
	@PutMapping("/upd/{fid}")
	public ResponseEntity<String> updateData(@PathVariable String fid,@Valid @RequestBody Food newfood)
	{
		String msg="FOOD ITEM UPDATED SUCCESSFULLY";
		Food existing = manageableFood(fid);
		if (!access.isAdmin()) {
			// Merchants cannot reassign a dish to another restaurant
			newfood.setRestaurantId(existing.getRestaurantId());
			newfood.setRestaurantName(existing.getRestaurantName());
		}
		fservice.updateData(fid, newfood);
		return new ResponseEntity<String>(msg,HttpStatus.OK);
	}

	@PutMapping("/stock/{fid}")
	public ResponseEntity<Food> toggleStock(@PathVariable String fid) {
		manageableFood(fid);
		Food updated = fservice.toggleStock(fid);
		if (updated != null) {
			return ResponseEntity.ok(updated);
		}
		return ResponseEntity.notFound().build();
	}

	@GetMapping("/category/{categoryId}")
	public ResponseEntity<List<Food>> getByCategory(@PathVariable String categoryId) {
		List<Food> list = fservice.getByCategory(categoryId);
		return ResponseEntity.ok(list);
	}

	@GetMapping("/restaurant/{restaurantId}")
	public ResponseEntity<List<Food>> getByRestaurant(@PathVariable String restaurantId) {
		List<Food> list = fservice.getByRestaurant(restaurantId);
		return ResponseEntity.ok(list);
	}
}